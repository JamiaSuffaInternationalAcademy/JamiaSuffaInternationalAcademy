import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { getSupabaseAdminClient } from '@/lib/supabase/server';

type Table = 'donations' | 'fee_payments';
type ProviderPayment = { id: string; order_id: string; amount: number; currency: string; status: string; amount_refunded: number };

function credentials() {
  const key = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key || !secret) throw new Error('Online payment is not configured. Please contact the academy.');
  return { key, secret };
}

async function providerRequest(path: string, options: RequestInit): Promise<unknown> {
  const { key, secret } = credentials();
  const response = await fetch(`https://api.razorpay.com/v1${path}`, {
    ...options,
    headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}`, 'Content-Type': 'application/json' },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Payment provider request failed (${response.status}). Please contact the academy.`);
  return response.json() as Promise<unknown>;
}

export function verifySignature(value: string, signature: string, secret: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac('sha256', secret).update(value).digest();
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string): boolean {
  return verifySignature(`${orderId}|${paymentId}`, signature, credentials().secret);
}

export async function createOrder(table: Table, id: string, checkoutId: string) {
  const supabase = getSupabaseAdminClient();
  const { data: payment, error } = await supabase.from(table).select('id,amount_paise,payment_status,payment_method,razorpay_order_id,razorpay_order_claimed_at').eq('id', id).eq('checkout_request_id', checkoutId).maybeSingle();
  if (error || !payment || payment.payment_method !== 'razorpay') throw new Error('Payment attempt was not found.');
  if (!['pending', 'failed'].includes(payment.payment_status)) throw new Error('This payment attempt has already been processed.');
  const amount = Number(payment.amount_paise);
  if (!Number.isSafeInteger(amount) || amount < 100 || amount > 1_000_000_000) throw new Error('The recorded payment amount is invalid. Contact the academy.');
  if (payment.razorpay_order_id) return { key: credentials().key, orderId: payment.razorpay_order_id, amount };
  const { data: claimed, error: claimError } = await supabase.from(table).update({ razorpay_order_claimed_at: new Date().toISOString() }).eq('id', id).is('razorpay_order_claimed_at', null).is('razorpay_order_id', null).select('id').maybeSingle();
  if (claimError || !claimed) throw new Error('This payment is being prepared or requires reconciliation. Please contact the academy before retrying.');
  const order = await providerRequest('/orders', { method: 'POST', body: JSON.stringify({ amount, currency: 'INR', receipt: id }) }) as { id?: string; amount?: number; currency?: string };
  if (!order.id || order.amount !== amount || order.currency !== 'INR') throw new Error('The provider returned an invalid order. Contact the academy before retrying.');
  const { data: saved, error: saveError } = await supabase.from(table).update({ razorpay_order_id: order.id }).eq('id', id).is('razorpay_order_id', null).select('id').maybeSingle();
  if (saveError || !saved) throw new Error('The payment order needs reconciliation. Contact the academy before retrying.');
  return { key: credentials().key, orderId: order.id, amount };
}

export async function reconcilePayment(paymentId: string, expectedOrderId: string) {
  if (!/^pay_[a-zA-Z0-9]+$/.test(paymentId) || !/^order_[a-zA-Z0-9]+$/.test(expectedOrderId)) throw new Error('Invalid payment reference.');
  const payment = await providerRequest(`/payments/${paymentId}`, { method: 'GET' }) as ProviderPayment;
  if (payment.id !== paymentId || payment.order_id !== expectedOrderId || payment.currency !== 'INR') throw new Error('The payment does not match its order.');
  const supabase = getSupabaseAdminClient();
  for (const table of ['donations', 'fee_payments'] as const) {
    const { data: row, error } = await supabase.from(table).select('id,amount_paise,payment_method,payment_status,razorpay_payment_id,receipt_token,receipt_number').eq('razorpay_order_id', expectedOrderId).maybeSingle();
    if (error) throw new Error('Payment record could not be loaded.');
    if (!row) continue;
    if (row.payment_method !== 'razorpay' || Number(row.amount_paise) !== payment.amount) throw new Error('The payment does not match its recorded amount.');
    if (row.razorpay_payment_id && row.razorpay_payment_id !== paymentId && ['verified', 'refunded'].includes(row.payment_status)) {
      return { table, id: row.id, status: row.payment_status as string, receiptToken: row.receipt_token as string | null, receiptNumber: row.receipt_number as string | null };
    }
    let status = payment.status === 'captured' ? 'verified' : payment.status === 'authorized' ? 'authorized' : payment.status === 'failed' ? 'failed' : 'pending';
    if (payment.amount_refunded >= payment.amount) status = 'refunded';
    if (row.payment_status === 'refunded' || (row.payment_status === 'verified' && status !== 'refunded')) status = row.payment_status;
    const { data: updated, error: updateError } = await supabase.from(table).update({ payment_status: status, razorpay_payment_id: paymentId, transaction_id: paymentId, ...(status === 'verified' ? { verified_at: new Date().toISOString() } : {}) }).eq('id', row.id).eq('payment_status', row.payment_status).select('receipt_token,receipt_number,payment_status').maybeSingle();
    if (updateError || !updated) throw new Error('Payment status changed concurrently. Retry reconciliation.');
    return { table, id: row.id, status: updated.payment_status as string, receiptToken: updated.receipt_token as string | null, receiptNumber: updated.receipt_number as string | null };
  }
  throw new Error('Payment order was not found.');
}

export async function reconcileRefund(paymentId: string) {
  if (!/^pay_[a-zA-Z0-9]+$/.test(paymentId)) throw new Error('Invalid payment reference.');
  const payment = await providerRequest(`/payments/${paymentId}`, { method: 'GET' }) as ProviderPayment;
  if (!payment.order_id) throw new Error('Refund payment has no order.');
  return reconcilePayment(paymentId, payment.order_id);
}
