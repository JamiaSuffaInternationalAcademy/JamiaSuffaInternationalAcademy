import { randomUUID } from 'node:crypto';
import { createOrder } from '@/lib/payments/razorpay';
import { assignedFeeAmount } from '@/lib/payments/fee-assignment';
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
    const rate = checkRateLimit(`fee-payment:${clientIp(request)}`, 12, 60_000);
    if (!rate.allowed) return Response.json({ error: 'Too many fee payment attempts. Please wait and try again.' }, { status: 429, headers: { ...noStore, 'Retry-After': String(rate.retryAfter) } });
    const body = await request.json() as Record<string, unknown>;
    const method = readText(body.method, 'Payment method', 20);
<<<<<<< HEAD
    if (method !== 'upi' && method !== 'bank_transfer' && method !== 'razorpay') throw new Error('Choose a valid payment method.');
    const studentName = readText(body.student_name, 'Student name', 120);
    const admissionNumber = readText(body.admission_number, 'Admission number', 60);
=======
    if (method !== 'upi' && method !== 'bank_transfer') throw new Error('Choose bank transfer or QR code payment.');
    const studentName = readPersonName(body.student_name, 'Student name');
    const admissionNumber = readText(body.admission_number, 'Enrolment number', 60);
>>>>>>> 96be7452adef1bebec4dd88ef470ba985978158d
    const studentClass = readText(body.student_class, 'Class', 60);
    const guardianName = readPersonName(body.guardian_name, 'Parent or guardian name');
    const guardianEmail = readOptionalEmail(body.guardian_email);
    const guardianMobile = readMobile(body.guardian_mobile);
    const category = readText(body.category, 'Fee category', 60);
    if (!studentName || !admissionNumber || !studentClass || !guardianName || !category) throw new Error('Student, guardian and fee category details are required.');
    let checkoutRequestId = body.checkout_request_id ? readUuid(body.checkout_request_id, 'Checkout request') : randomUUID();
    const publicSupabase = await getPublicSupabaseClient();
    const [{ data: config }, { data: categoryRow }] = await Promise.all([
      publicSupabase.from('fee_payment_config').select(paymentConfigFields).eq('is_published', true).maybeSingle(),
      publicSupabase.from('fee_categories').select('slug,amount_paise,is_amount_editable').eq('slug', category).eq('is_visible', true).maybeSingle(),
    ]);
    if (!config || (method === 'razorpay' ? !config.razorpay_enabled : method === 'upi' ? !config.qr_code_url : !hasBankDetails(config as PaymentConfig))) throw new Error('This payment method is temporarily unavailable. Please contact the academy.');
    if (!categoryRow) throw new Error('This fee category is not currently available.');
    const adminSupabase = getSupabaseAdminClient();
<<<<<<< HEAD
    let assignmentId: string | null = null;
    let assignedAmount = 0;
    if (method === 'razorpay') {
      assignmentId = readUuid(body.fee_assignment_id, 'Fee assignment code');
      const { data: assignment, error: assignmentError } = await adminSupabase.from('fee_assignments').select('admission_number,guardian_email,fee_category_slug,amount_paise').eq('id', assignmentId).maybeSingle();
      if (assignmentError) {
        console.error('Fee assignment lookup failed:', { code: assignmentError.code });
        throw new Error('Fee assignments are temporarily unavailable. Please contact the academy.');
      }
      const amount = assignedFeeAmount(assignment, admissionNumber, guardianEmail, category);
      if (amount === null) throw new Error('Fee assignment not found. Check the assignment code, admission number, email and fee type with the academy.');
      assignedAmount = amount;
      const { data: prior, error: priorError } = await adminSupabase.from('fee_payments').select('checkout_request_id').eq('fee_assignment_id', assignmentId).maybeSingle();
      if (priorError) throw new Error('The fee assignment could not be checked. Please contact the academy.');
      if (prior) checkoutRequestId = prior.checkout_request_id;
    }
    const requestedAmount = Number(body.amount);
    const amountPaise = method === 'razorpay' ? assignedAmount : categoryRow.amount_paise && !categoryRow.is_amount_editable ? categoryRow.amount_paise : Number.isSafeInteger(requestedAmount) && requestedAmount >= 100 ? requestedAmount * 100 : 0;
    if (!amountPaise || amountPaise > 1_000_000_000) throw new Error('Enter a valid fee amount between Rs 100 and Rs 1,00,00,000.');
    const { data: existing } = await adminSupabase.from('fee_payments').select('id, payment_status, amount_paise, payment_method, fee_category_slug, guardian_email, admission_number').eq('checkout_request_id', checkoutRequestId).maybeSingle();
=======
    const { data: existing, error: lookupError } = await adminSupabase.from('fee_payments').select('id, payment_status, amount_paise, payment_method, fee_category_slug, guardian_email, admission_number').eq('checkout_request_id', checkoutRequestId).maybeSingle();
    if (lookupError) {
      logDatabaseError('look up fee payment', lookupError);
      throw new Error('Fee payment could not be recorded. Please try again.');
    }
>>>>>>> 96be7452adef1bebec4dd88ef470ba985978158d
    if (existing) {
      if (existing.payment_status !== 'pending' && !(method === 'razorpay' && existing.payment_status === 'failed')) throw new Error('This fee assignment has already been processed or is awaiting confirmation. Please contact the academy.');
      if (existing.payment_method !== method || existing.fee_category_slug !== category || existing.guardian_email !== guardianEmail || existing.admission_number !== admissionNumber || existing.amount_paise !== amountPaise) throw new Error('The payment details changed. Please start a new attempt.');
      const online = method === 'razorpay' ? await createOrder('fee_payments', existing.id, checkoutRequestId) : null;
      return Response.json({ feePaymentId: existing.id, checkoutRequestId, amount: Number(existing.amount_paise) / 100, qrCodeUrl: config.qr_code_url, online }, { headers: noStore });
    }
    const { data: payment, error } = await adminSupabase.from('fee_payments').insert({
      checkout_request_id: checkoutRequestId,
      student_name: studentName,
      admission_number: admissionNumber,
      student_class: studentClass,
      guardian_name: guardianName,
      guardian_email: guardianEmail,
      guardian_mobile: guardianMobile,
      fee_category_slug: category,
      amount_paise: amountPaise,
      payment_method: method,
      payment_status: 'pending',
      note: readText(body.note, 'Note', 300, false),
      ...(assignmentId ? { fee_assignment_id: assignmentId } : {}),
    }).select('id').single();
<<<<<<< HEAD
    if (error?.code === '23505') throw new Error('This fee assignment is already being processed. Please retry or contact the academy.');
    if (error || !payment) throw new Error('Fee payment could not be recorded. Please try again.');
    const online = method === 'razorpay' ? await createOrder('fee_payments', payment.id, checkoutRequestId) : null;
    return Response.json({ feePaymentId: payment.id, checkoutRequestId, amount: amountPaise / 100, qrCodeUrl: config.qr_code_url, online }, { status: 201, headers: noStore });
=======
    if (error || !payment) {
      logDatabaseError('record fee payment', error);
      throw new Error('Fee payment could not be recorded. Please try again.');
    }
    return Response.json({ feePaymentId: payment.id, checkoutRequestId, amount: amountPaise / 100, qrCodeUrl: config.qr_code_url }, { status: 201, headers: noStore });
>>>>>>> 96be7452adef1bebec4dd88ef470ba985978158d
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Fee payment could not be submitted.' }, { status: 400, headers: noStore });
  }
}

export async function PATCH(request: Request) {
  try {
    const rate = checkRateLimit(`fee-payment-reference:${clientIp(request)}`, 12, 60_000);
    if (!rate.allowed) return Response.json({ error: 'Too many submission attempts. Please wait and try again.' }, { status: 429, headers: { ...noStore, 'Retry-After': String(rate.retryAfter) } });
    const body = await request.json() as Record<string, unknown>;
    const id = readUuid(body.feePaymentId, 'Fee payment id');
    const checkoutRequestId = readUuid(body.checkoutRequestId, 'Checkout request');
    const transactionId = readPaymentReference(body.transactionId);
    const supabase = getSupabaseAdminClient();
<<<<<<< HEAD
    const { data, error } = await supabase.from('fee_payments').update({ transaction_id: transactionId, submitted_reference_key: transactionId?.replace(/\s+/g, '').toUpperCase() }).eq('id', id).eq('checkout_request_id', checkoutRequestId).eq('payment_status', 'pending').in('payment_method', ['upi', 'bank_transfer']).is('transaction_id', null).select('id').maybeSingle();
=======
    const { data, error } = await supabase.from('fee_payments').update({ transaction_id: transactionId, submitted_reference_key: transactionId }).eq('id', id).eq('checkout_request_id', checkoutRequestId).eq('payment_status', 'pending').is('transaction_id', null).select('id').maybeSingle();
>>>>>>> 96be7452adef1bebec4dd88ef470ba985978158d
    if (error?.code === '23505') throw new Error('This transaction reference has already been submitted for a fee payment.');
    if (error) {
      logDatabaseError('save fee payment reference', error);
      throw new Error('This fee payment could not be updated. Please try again.');
    }
    if (!data) {
      const { data: existing } = await supabase.from('fee_payments').select('transaction_id').eq('id', id).eq('checkout_request_id', checkoutRequestId).maybeSingle();
      if (existing?.transaction_id === transactionId) return Response.json({ ok: true }, { headers: noStore });
      throw new Error('This fee payment could not be updated. Please contact the academy.');
    }
    return Response.json({ ok: true }, { headers: noStore });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Fee payment reference could not be saved.' }, { status: 400, headers: noStore });
  }
}
