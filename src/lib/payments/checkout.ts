'use client';

type Confirmation = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type Options = { key: string; orderId: string; amount: number; name: string; email: string; mobile: string };
type RazorpayOptions = { key: string; amount: number; currency: string; order_id: string; name: string; prefill: { name: string; email: string; contact: string }; theme: { color: string }; handler: (value: Confirmation) => void; modal: { ondismiss: () => void } };

declare global {
  interface Window { Razorpay?: new (options: RazorpayOptions) => { open: () => void } }
}

export async function openCheckout(options: Options): Promise<Confirmation> {
  if (!window.Razorpay) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve();
      script.onerror = () => { script.remove(); reject(new Error('Razorpay Checkout could not load. Check your connection and retry.')); };
      document.head.appendChild(script);
    });
  }
  if (!window.Razorpay) throw new Error('Razorpay Checkout could not load.');
  const Razorpay = window.Razorpay;
  return new Promise((resolve, reject) => {
    const checkout = new Razorpay({ key: options.key, amount: options.amount, currency: 'INR', order_id: options.orderId, name: 'Jamia Suffa International Academy', prefill: { name: options.name, email: options.email, contact: options.mobile }, theme: { color: '#10234c' }, handler: resolve, modal: { ondismiss: () => reject(new Error('Checkout was closed. You can retry this payment.')) } });
    checkout.open();
  });
}
