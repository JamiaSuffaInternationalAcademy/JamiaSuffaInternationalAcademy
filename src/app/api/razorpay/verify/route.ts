import { getSupabaseAdminClient } from '@/lib/supabase/server';
import { reconcilePayment, verifyCheckoutSignature } from '@/lib/payments/razorpay';
import { readText, readUuid } from '@/lib/validation';
import { checkRateLimit } from '@/lib/rate-limit';

export async function POST(request: Request) {
  const rate = checkRateLimit(`razorpay-verify:${request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'}`, 30, 60_000);
  if (!rate.allowed) return Response.json({ error: 'Too many attempts. Please try again later.' }, { status: 429 });
  try {
    const body = await request.json() as Record<string, unknown>;
    const table = body.type === 'donation' ? 'donations' : body.type === 'fee' ? 'fee_payments' : null;
    if (!table) throw new Error('Invalid payment type.');
    const id = readUuid(body.id, 'Payment');
    const checkoutId = readUuid(body.checkoutRequestId, 'Checkout request');
    const orderId = readText(body.razorpay_order_id, 'Order', 80);
    const paymentId = readText(body.razorpay_payment_id, 'Payment', 80);
    const signature = readText(body.razorpay_signature, 'Signature', 64);
    if (!orderId || !paymentId || !signature) throw new Error('Missing payment confirmation.');
    const { data: row, error } = await getSupabaseAdminClient().from(table).select('razorpay_order_id').eq('id', id).eq('checkout_request_id', checkoutId).eq('payment_method', 'razorpay').maybeSingle();
    if (error || !row || row.razorpay_order_id !== orderId || !verifyCheckoutSignature(row.razorpay_order_id, paymentId, signature)) throw new Error('Payment confirmation could not be verified.');
    const result = await reconcilePayment(paymentId, orderId);
    const receipt = result.status === 'verified' && result.receiptToken ? `/api/${table === 'donations' ? 'donations' : 'fee-payments'}/receipt?${table === 'donations' ? 'donationId' : 'feePaymentId'}=${id}&token=${result.receiptToken}` : null;
    return Response.json({ status: result.status, receipt }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Payment could not be confirmed.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
  }
}
