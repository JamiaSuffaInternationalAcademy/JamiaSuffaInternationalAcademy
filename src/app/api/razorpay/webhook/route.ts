import { reconcilePayment, reconcileRefund, verifySignature } from '@/lib/payments/razorpay';

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return new Response('Webhook is not configured.', { status: 503 });
  const raw = await request.text();
  if (Buffer.byteLength(raw, 'utf8') > 131_072) return new Response('Payload too large.', { status: 413 });
  const signature = request.headers.get('x-razorpay-signature') ?? '';
  if (!verifySignature(raw, signature, secret)) return new Response('Invalid signature.', { status: 401 });
  try {
    const event = JSON.parse(raw) as { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string } }; refund?: { entity?: { payment_id?: string } } } };
    if (!['payment.authorized', 'payment.captured', 'payment.failed', 'order.paid', 'refund.processed'].includes(event.event ?? '')) return new Response('Ignored.', { status: 200 });
    const paymentId = event.payload?.payment?.entity?.id;
    const orderId = event.payload?.payment?.entity?.order_id;
    const refundPaymentId = event.payload?.refund?.entity?.payment_id;
    if (paymentId && orderId) await reconcilePayment(paymentId, orderId);
    else if (event.event === 'refund.processed' && refundPaymentId) await reconcileRefund(refundPaymentId);
    else return new Response('Payment information is unavailable.', { status: 503 });
    return new Response('OK', { status: 200 });
  } catch {
    return new Response('Payment reconciliation failed.', { status: 503 });
  }
}
