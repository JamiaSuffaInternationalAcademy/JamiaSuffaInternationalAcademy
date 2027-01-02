'use client';

import { useState } from 'react';
import { CheckCircle2, LockKeyhole } from 'lucide-react';
import { AMOUNT_HINT, cleanMobile, isValidAmount, MOBILE_HINT, MOBILE_PATTERN, NAME_HINT, NAME_PATTERN } from '@/lib/payment-fields';
import PaymentStep from '@/components/payment-step';
import PaymentMethodPicker, { type PaymentMethod } from '@/components/payment-method-picker';
import { DonationCategory } from '@/lib/donations';
import { openCheckout } from '@/lib/payments/checkout';

type PaymentSession = { donationId: string; checkoutRequestId: string; amount: number; qrCodeUrl: string; online?: { key: string; orderId: string; amount: number } };
type Confirmation = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type PendingConfirmation = { id: string; checkoutRequestId: string; confirmation: Confirmation };

export default function DonationForm({ categories, onlineEnabled }: { categories: DonationCategory[]; onlineEnabled: boolean }) {
  const [category, setCategory] = useState<DonationCategory['slug']>(categories[0]?.slug ?? 'general');
  const [amount, setAmount] = useState(categories[0]?.suggested_amounts[0] ?? 1000);
  const [custom, setCustom] = useState('');
  const [form, setForm] = useState({ name: '', email: '', mobile: '', anonymous: false });
<<<<<<< HEAD
  const [method, setMethod] = useState<'upi' | 'bank_transfer' | 'razorpay'>('bank_transfer');
=======
  const [method, setMethod] = useState<PaymentMethod>('bank_transfer');
>>>>>>> 96be7452adef1bebec4dd88ef470ba985978158d
  const [transactionId, setTransactionId] = useState('');
  const [confirmation, setConfirmation] = useState<PendingConfirmation | null>(null);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [session, setSession] = useState<PaymentSession | null>(null);
  const [state, setState] = useState<'idle' | 'saving' | 'submitted' | 'online-success' | 'confirming' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [checkoutRequestId, setCheckoutRequestId] = useState(() => crypto.randomUUID());
  const selectedAmount = custom ? Number(custom) || 0 : amount;
  const amounts = categories.find((item) => item.slug === category)?.suggested_amounts ?? [];

  function update(key: 'name' | 'email' | 'mobile', value: string) { setForm((current) => ({ ...current, [key]: value })); }

  async function startPayment(event: React.FormEvent) {
    event.preventDefault();
    if (!isValidAmount(selectedAmount)) {
      setState('error');
      setMessage(AMOUNT_HINT);
      return;
    }
    setState('saving');
    setMessage('');
    try {
      const response = await fetch('/api/donations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, category, amount: selectedAmount, checkout_request_id: checkoutRequestId, method }) });
      const result = await response.json() as { error?: string } & Partial<PaymentSession>;
      if (!response.ok || !result.donationId || !result.checkoutRequestId || (method === 'upi' && !result.qrCodeUrl) || result.amount === undefined) throw new Error(result.error || 'Donation could not be started.');
      if (method === 'razorpay') {
        if (!result.online) throw new Error('Online payment is unavailable. Please contact the academy.');
        const completed = await openCheckout({ ...result.online, name: form.name, email: form.email, mobile: form.mobile });
        const pending = { id: result.donationId, checkoutRequestId: result.checkoutRequestId, confirmation: completed };
        setConfirmation(pending);
        try { await verifyPayment(pending); } catch (error) { setState('confirming'); setMessage(error instanceof Error ? error.message : 'Payment confirmation could not be checked.'); }
      } else {
        setSession({ donationId: result.donationId, checkoutRequestId: result.checkoutRequestId, amount: result.amount, qrCodeUrl: result.qrCodeUrl ?? '' });
        setState('idle');
      }
    } catch (error) {
      setState(confirmation ? 'confirming' : 'error');
      setMessage(error instanceof Error ? error.message : 'Please try again.');
    }
  }

  async function verifyPayment(pending: PendingConfirmation) {
    setState('saving');
    const response = await fetch('/api/razorpay/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'donation', id: pending.id, checkoutRequestId: pending.checkoutRequestId, ...pending.confirmation }) });
    const result = await response.json() as { error?: string; status?: string; receipt?: string | null };
    if (!response.ok) throw new Error(result.error || 'Payment confirmation could not be checked.');
    if (result.status === 'verified') { setReceipt(result.receipt ?? null); setState('online-success'); setMessage('Your donation was received. Thank you.'); }
    else {
      setState('confirming');
      setMessage(result.status === 'refunded' ? 'This payment has been refunded. Please contact the academy if you need help.' : result.status === 'failed' ? 'This payment failed. Please contact the academy before making another attempt.' : 'Your payment is awaiting confirmation. Please check its status before making another payment.');
    }
  }

  async function retryConfirmation() {
    if (!confirmation) return;
    try { await verifyPayment(confirmation); }
    catch (error) { setState('confirming'); setMessage(error instanceof Error ? error.message : 'Payment confirmation could not be checked.'); }
  }

  async function uploadProof() {
    if (!proofFile || !session) return;
    const formData = new FormData();
    formData.append('paymentType', 'donation');
    formData.append('paymentId', session.donationId);
    formData.append('checkoutRequestId', session.checkoutRequestId);
    formData.append('file', proofFile);
    const response = await fetch('/api/payment-proof', { method: 'POST', body: formData });
    const result = await response.json() as { error?: string };
    if (!response.ok) throw new Error(result.error || 'Payment proof could not be uploaded.');
  }

  async function submitPayment(event: React.FormEvent) {
    event.preventDefault();
    if (!session) return;
    setState('saving');
    setMessage('');
    try {
      await uploadProof();
      const response = await fetch('/api/donations', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ donationId: session.donationId, checkoutRequestId: session.checkoutRequestId, transactionId }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Donation reference could not be submitted.');
      setState('submitted');
      setMessage('Thank you. Your donation is awaiting academy verification.');
    } catch (error) {
      setState('error');
      setMessage(error instanceof Error ? error.message : 'Please try again.');
    }
  }

  function changeDetails() {
    setSession(null);
    setState('idle');
    setMessage('');
    setTransactionId('');
    setProofFile(null);
    setCheckoutRequestId(crypto.randomUUID());
  }

<<<<<<< HEAD
  return <div className="donate-form-card"><div className="donate-form-head"><span className="kicker">Make a contribution</span><h2>Support a child’s <em>journey.</em></h2><p>Complete your details first. Choose an available payment method.</p></div>{state === 'online-success' ? <div className="donate-success"><CheckCircle2 size={26}/><h3>{message}</h3>{receipt && <a className="button button-dark" href={receipt}>Download receipt</a>}</div> : state === 'confirming' || (state === 'saving' && confirmation) ? <div className="donate-success"><h3>Checking your payment</h3><p role="status">{message}</p><button className="button button-dark" type="button" disabled={state === 'saving'} onClick={() => void retryConfirmation()}>{state === 'saving' ? 'Checking...' : 'Check payment status'}</button></div> : state === 'submitted' ? <div className="donate-success"><CheckCircle2 size={26}/><h3>{message}</h3><p>The academy team will compare your UTR with the payment statement before issuing a receipt.</p></div> : session ? <div className="qr-payment-step"><div className="qr-payment-heading"><QrCode size={22}/><div><strong>Transfer ₹{session.amount.toLocaleString('en-IN')}</strong><span>Complete the transfer, then submit the UTR below.</span></div></div>{method === 'upi' && <img className="donate-payment-qr" src={session.qrCodeUrl} alt="Donation payment QR code" width={240} height={240}/>}<form className="donate-form qr-payment-form" onSubmit={submitPayment}><label>Transaction reference / UTR<input required value={transactionId} onChange={(event) => setTransactionId(event.target.value)} placeholder="Enter the reference from your payment app" /></label><label>Payment proof <span className="field-optional">(optional)</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setProofFile(event.target.files?.[0] ?? null)} /></label><button className="button button-dark" type="submit" disabled={state === 'saving'}>{state === 'saving' ? 'Submitting…' : 'Submit payment for verification'}</button>{state === 'error' && <p className="donate-error" role="alert">{message}</p>}</form><button type="button" className="payment-change-button" onClick={changeDetails}>Change donation details</button></div> : <form onSubmit={startPayment} className="donate-form"><label>Donation category<select value={category} onChange={(event) => { setCategory(event.target.value as DonationCategory['slug']); setCustom(''); }}>{categories.filter((item) => ['zakat', 'sadaqah', 'general'].includes(item.slug)).map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label><div className="donate-amounts"><span className="donate-label">Amount (INR)</span><div>{amounts.map((value) => <button type="button" key={value} className={amount === value && !custom ? 'is-selected' : ''} onClick={() => { setAmount(value); setCustom(''); }}>₹{value.toLocaleString('en-IN')}</button>)}</div><input inputMode="numeric" placeholder="Custom amount" value={custom} onChange={(event) => setCustom(event.target.value.replace(/\D/g, ''))}/></div><div className="donate-form-grid"><label>Name<input required value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="Your name" /></label><label>Email<input type="email" required value={form.email} onChange={(event) => update('email', event.target.value)} placeholder="you@example.com" /></label><label>Mobile number<input required value={form.mobile} onChange={(event) => update('mobile', event.target.value)} placeholder="10-digit mobile number" /></label></div><label className="donate-check"><input type="checkbox" checked={form.anonymous} onChange={(event) => setForm((current) => ({ ...current, anonymous: event.target.checked }))}/> Keep my name anonymous in public acknowledgements</label><label>Payment method<select value={method} onChange={(event) => setMethod(event.target.value as 'upi' | 'bank_transfer' | 'razorpay')}><option value="bank_transfer">Bank transfer</option><option value="upi">QR code payment</option>{onlineEnabled && <option value="razorpay">Online Payment (UPI, Cards &amp; Net Banking)</option>}</select></label><button className="button button-dark" type="submit" disabled={state === 'saving'}>{state === 'saving' ? 'Preparing payment…' : `Continue to payment · ₹${selectedAmount.toLocaleString('en-IN')}`}</button>{state === 'error' && <p className="donate-error" role="alert">{message}</p>}<small className="donate-secure"><LockKeyhole size={13}/> {method === 'razorpay' ? 'Your payment is confirmed after capture by Razorpay.' : 'Your payment is verified against the academy statement before approval.'}</small></form>}</div>;
=======
  return <div className="donate-form-card"><div className="donate-form-head"><span className="kicker">Make a contribution</span><h2>Support a child’s <em>journey.</em></h2><p>{session ? 'Your details are saved. Make the payment, then submit the UTR.' : 'Complete your details first. Choose bank transfer or QR code payment.'}</p></div>{state === 'submitted' ? <div className="donate-success"><CheckCircle2 size={26}/><h3>{message}</h3><p>The academy team will compare your UTR with the payment statement before issuing a receipt.</p></div> : session ? <PaymentStep amount={session.amount} method={method} qrCodeUrl={session.qrCodeUrl} transactionId={transactionId} onTransactionId={setTransactionId} proofFile={proofFile} onProofFile={setProofFile} saving={state === 'saving'} error={state === 'error' ? message : ''} onSubmit={submitPayment} onBack={changeDetails}/> : <form onSubmit={startPayment} className="donate-form"><h3 className="pay-section-title">Your donation</h3><label>Donation category<select value={category} onChange={(event) => { setCategory(event.target.value as DonationCategory['slug']); setCustom(''); }}>{categories.filter((item) => ['zakat', 'sadaqah', 'general'].includes(item.slug)).map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label><div className="donate-amounts"><span className="donate-label">Amount</span><div>{amounts.map((value) => <button type="button" key={value} className={amount === value && !custom ? 'is-selected' : ''} onClick={() => { setAmount(value); setCustom(''); }}>₹{value.toLocaleString('en-IN')}</button>)}</div><span className="pay-amount"><span aria-hidden="true">₹</span><input inputMode="numeric" aria-label="Custom amount in rupees" placeholder="Or enter another amount" value={custom} onChange={(event) => setCustom(event.target.value.replace(/\D/g, ''))}/></span></div><h3 className="pay-section-title">Your details</h3><div className="donate-form-grid"><label>Name<input required maxLength={120} minLength={2} pattern={NAME_PATTERN} title={NAME_HINT} autoComplete="name" value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="Your name" /></label><label>Mobile number<input required type="tel" inputMode="numeric" pattern={MOBILE_PATTERN} title={MOBILE_HINT} autoComplete="tel" value={form.mobile} onChange={(event) => update('mobile', cleanMobile(event.target.value))} placeholder="10-digit mobile number" /></label><label className="is-wide"><span>Email <span className="field-optional">(optional)</span></span><input type="email" maxLength={254} autoComplete="email" value={form.email} onChange={(event) => update('email', event.target.value)} placeholder="you@example.com" /></label></div><label className="donate-check"><input type="checkbox" checked={form.anonymous} onChange={(event) => setForm((current) => ({ ...current, anonymous: event.target.checked }))}/> Keep my name anonymous in public acknowledgements</label><PaymentMethodPicker value={method} onChange={setMethod}/><button className="button button-dark" type="submit" disabled={state === 'saving'}>{state === 'saving' ? 'Preparing payment…' : selectedAmount > 0 ? `Continue to payment · ₹${selectedAmount.toLocaleString('en-IN')}` : 'Continue to payment'}</button>{state === 'error' && <p className="donate-error" role="alert">{message}</p>}<small className="donate-secure"><LockKeyhole size={13}/> Your payment is verified against the academy statement before approval.</small></form>}</div>;
>>>>>>> 96be7452adef1bebec4dd88ef470ba985978158d
}
