import { randomUUID } from 'node:crypto';
import { createOrder } from '@/lib/payments/razorpay';
import { isValidDonationAmount } from '@/lib/payment-fields';
import { hasBankDetails, paymentConfigFields, type PaymentConfig } from '@/lib/payment-config';
import { getPublicSupabaseClient, getSupabaseAdminClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { readMobile, readOptionalEmail, readPaymentReference, readPersonName, readText, readUuid } from '@/lib/validation';

const noStore = { 'Cache-Control': 'no-store' };

function clientIp(request: Request) {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

// Keeps the database cause in the server logs; the visitor only sees a generic message.
function logDatabaseError(action: string, error: { code?: string; message: string } | null) {
  console.error(`Unable to ${action}:`, { code: error?.code, message: error?.message });
}

export async function POST(request: Request) {
  try {
    const rate = checkRateLimit(`donation:${clientIp(request)}`, 12, 60_000);
    if (!rate.allowed) return Response.json({ error: 'Too many donation attempts. Please wait and try again.' }, { status: 429, headers: { ...noStore, 'Retry-After': String(rate.retryAfter) } });
    const body = await request.json() as Record<string, unknown>;
    const method = readText(body.method, 'Payment method', 20);
    if (method !== 'upi' && method !== 'bank_transfer' && method !== 'razorpay') throw new Error('Choose a valid payment method.');
    const name = readPersonName(body.name, 'Name');
    const email = readOptionalEmail(body.email);
    const mobile = readMobile(body.mobile);
    const category = readText(body.category, 'Donation category', 30);
    const amount = body.amount;
    if (!category || !['zakat', 'sadaqah', 'general'].includes(category)) throw new Error('Choose a valid donation category.');
    if (typeof amount !== 'number' || !isValidDonationAmount(amount)) throw new Error('Donation amount must be a whole rupee amount between Rs 1 and Rs 1,00,00,000.');
    const checkoutRequestId = body.checkout_request_id ? readUuid(body.checkout_request_id, 'Checkout request') : randomUUID();
    const publicSupabase = await getPublicSupabaseClient();
    const { data: config } = await publicSupabase.from('donation_payment_config').select(paymentConfigFields).eq('is_published', true).maybeSingle();
    if (!config || (method === 'razorpay' ? !config.razorpay_enabled : method === 'upi' ? !config.qr_code_url : !hasBankDetails(config as PaymentConfig))) throw new Error('This payment method is temporarily unavailable. Please contact the academy.');
    const { data: categoryRow } = await publicSupabase.from('donation_categories').select('slug').eq('slug', category).eq('is_visible', true).maybeSingle();
    if (!categoryRow) throw new Error('This donation category is not currently available.');
    const adminSupabase = getSupabaseAdminClient();
    if (method === 'razorpay') {
      const { error: migrationError } = await adminSupabase.from('donations').select('razorpay_order_claimed_at').limit(0);
      if (migrationError) throw new Error('Online payment is not ready. Please contact the academy.');
    }
    const { data: existing, error: lookupError } = await adminSupabase.from('donations').select('id, payment_status, amount_paise, payment_method, category_slug, donor_email').eq('checkout_request_id', checkoutRequestId).maybeSingle();
    if (lookupError) {
      logDatabaseError('look up donation', lookupError);
      throw new Error('Donation could not be recorded. Please try again.');
    }
    if (existing) {
      if (existing.payment_status !== 'pending' && !(method === 'razorpay' && existing.payment_status === 'failed')) throw new Error('This donation attempt has already been processed.');
      if (existing.payment_method !== method || existing.category_slug !== category || existing.donor_email !== email || Number(existing.amount_paise) !== amount * 100) throw new Error('The donation details changed. Please start a new attempt.');
      const online = method === 'razorpay' ? await createOrder('donations', existing.id, checkoutRequestId) : null;
      return Response.json({ donationId: existing.id, checkoutRequestId, amount: Number(existing.amount_paise) / 100, qrCodeUrl: config.qr_code_url, online }, { headers: noStore });
    }
    const { data: donation, error } = await adminSupabase.from('donations').insert({
      checkout_request_id: checkoutRequestId,
      donor_name: body.anonymous === true ? null : name,
      donor_email: email,
      donor_mobile: mobile,
      category_slug: category,
      amount_paise: amount * 100,
      is_anonymous: body.anonymous === true,
      payment_method: method,
      payment_status: 'pending',
    }).select('id').single();
    if (error || !donation) {
      logDatabaseError('record donation', error);
      throw new Error('Donation could not be recorded. Please try again.');
    }
    const online = method === 'razorpay' ? await createOrder('donations', donation.id, checkoutRequestId) : null;
    return Response.json({ donationId: donation.id, checkoutRequestId, amount, qrCodeUrl: config.qr_code_url, online }, { status: 201, headers: noStore });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Donation could not be submitted.' }, { status: 400, headers: noStore });
  }
}

export async function PATCH(request: Request) {
  try {
    const rate = checkRateLimit(`donation-reference:${clientIp(request)}`, 12, 60_000);
    if (!rate.allowed) return Response.json({ error: 'Too many submission attempts. Please wait and try again.' }, { status: 429, headers: { ...noStore, 'Retry-After': String(rate.retryAfter) } });
    const body = await request.json() as Record<string, unknown>;
    const id = readUuid(body.donationId, 'Donation id');
    const checkoutRequestId = readUuid(body.checkoutRequestId, 'Checkout request');
    const transactionId = readPaymentReference(body.transactionId);
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase.from('donations').update({ transaction_id: transactionId, submitted_reference_key: transactionId }).eq('id', id).eq('checkout_request_id', checkoutRequestId).eq('payment_status', 'pending').in('payment_method', ['upi', 'bank_transfer']).is('transaction_id', null).select('id').maybeSingle();
    if (error?.code === '23505') throw new Error('This transaction reference has already been submitted for a donation.');
    if (error) {
      logDatabaseError('save donation reference', error);
      throw new Error('This donation could not be updated. Please try again.');
    }
    if (!data) {
      const { data: existing } = await supabase.from('donations').select('transaction_id').eq('id', id).eq('checkout_request_id', checkoutRequestId).maybeSingle();
      if (existing?.transaction_id === transactionId) return Response.json({ ok: true }, { headers: noStore });
      throw new Error('This donation could not be updated. Please contact the academy.');
    }
    return Response.json({ ok: true }, { headers: noStore });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Donation reference could not be saved.' }, { status: 400, headers: noStore });
  }
}
