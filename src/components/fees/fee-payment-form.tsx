'use client';

import { useState } from 'react';
import { CheckCircle2, LockKeyhole, QrCode } from 'lucide-react';
import { FeeCategory } from '@/lib/fees';

type PaymentSession = { feePaymentId: string; checkoutRequestId: string; amount: number; qrCodeUrl: string };

export default function FeePaymentForm({ categories }: { categories: FeeCategory[] }) {
  const [category, setCategory] = useState(categories[0]?.slug ?? 'monthly-fees');
  const [form, setForm] = useState({ student_name: '', admission_number: '', student_class: '', guardian_name: '', guardian_email: '', guardian_mobile: '', amount: '', note: '' });
  const [method, setMethod] = useState<'upi' | 'bank_transfer'>('bank_transfer');
  const [transactionId, setTransactionId] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [session, setSession] = useState<PaymentSession | null>(null);
  const [state, setState] = useState<'idle' | 'saving' | 'submitted' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [checkoutRequestId, setCheckoutRequestId] = useState(() => crypto.randomUUID());
  const selectedCategory = categories.find((item) => item.slug === category) ?? categories[0];
  const amount = selectedCategory?.amount_paise && !selectedCategory.is_amount_editable ? selectedCategory.amount_paise / 100 : Number(form.amount) || 0;

  function update(key: keyof typeof form, value: string) { setForm((current) => ({ ...current, [key]: value })); }

  async function startPayment(event: React.FormEvent) {
    event.preventDefault();
    setState('saving');
    setMessage('');
    try {
      const response = await fetch('/api/fee-payments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, category, amount, checkout_request_id: checkoutRequestId, method }) });
      const result = await response.json() as { error?: string } & Partial<PaymentSession>;
      if (!response.ok || !result.feePaymentId || !result.checkoutRequestId || (method === 'upi' && !result.qrCodeUrl) || result.amount === undefined) throw new Error(result.error || 'Fee payment could not be started.');
      setSession({ feePaymentId: result.feePaymentId, checkoutRequestId: result.checkoutRequestId, amount: result.amount, qrCodeUrl: result.qrCodeUrl ?? '' });
      setState('idle');
    } catch (error) {
      setState('error');
      setMessage(error instanceof Error ? error.message : 'Please try again.');
    }
  }

  async function uploadProof() {
    if (!proofFile || !session) return;
    const formData = new FormData();
    formData.append('paymentType', 'fee');
    formData.append('paymentId', session.feePaymentId);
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
      const response = await fetch('/api/fee-payments', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ feePaymentId: session.feePaymentId, checkoutRequestId: session.checkoutRequestId, transactionId }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Fee payment reference could not be submitted.');
      setState('submitted');
      setMessage('Your fee payment is awaiting academy verification.');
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

  return <div className="fee-form-card"><div className="fee-form-head"><span className="kicker">Secure fee desk</span><h2>Keep their learning <em>moving.</em></h2><p>Submit the student and parent details first. Choose bank transfer or QR code payment.</p></div>{state === 'submitted' ? <div className="fee-success"><CheckCircle2 size={26}/><h3>{message}</h3><p>The academy team will match your UTR with the payment statement before issuing a receipt.</p></div> : session ? <div className="qr-payment-step"><div className="qr-payment-heading"><QrCode size={22}/><div><strong>Transfer ₹{session.amount.toLocaleString('en-IN')}</strong><span>Complete the transfer, then submit the UTR below.</span></div></div>{method === 'upi' && <img className="fee-payment-qr" src={session.qrCodeUrl} alt="Fee payment QR code" width={240} height={240}/>}<form className="fee-form qr-payment-form" onSubmit={submitPayment}><label>Transaction reference / UTR<input required value={transactionId} onChange={(event) => setTransactionId(event.target.value)} placeholder="Enter the reference from your payment app" /></label><label>Payment proof <span className="field-optional">(optional)</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setProofFile(event.target.files?.[0] ?? null)} /></label><button className="button button-dark" type="submit" disabled={state === 'saving'}>{state === 'saving' ? 'Submitting…' : 'Submit payment for verification'}</button>{state === 'error' && <p className="donate-error" role="alert">{message}</p>}</form><button type="button" className="payment-change-button" onClick={changeDetails}>Change payment details</button></div> : <form className="fee-form" onSubmit={startPayment}><div className="fee-section-label">Student details</div><div className="fee-form-grid"><label>Student name<input required value={form.student_name} onChange={(event) => update('student_name', event.target.value)} /></label><label>Admission number<input required value={form.admission_number} onChange={(event) => update('admission_number', event.target.value)} /></label><label>Class / grade<input required value={form.student_class} onChange={(event) => update('student_class', event.target.value)} placeholder="e.g. Class 6" /></label><label>Fee type<select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label></div><div className="fee-section-label">Parent or guardian</div><div className="fee-form-grid"><label>Name<input required value={form.guardian_name} onChange={(event) => update('guardian_name', event.target.value)} /></label><label>Email<input type="email" required value={form.guardian_email} onChange={(event) => update('guardian_email', event.target.value)} /></label><label>Mobile number<input required value={form.guardian_mobile} onChange={(event) => update('guardian_mobile', event.target.value)} /></label><label>Amount (INR)<input required inputMode="numeric" value={selectedCategory?.amount_paise && !selectedCategory.is_amount_editable ? String(amount) : form.amount} disabled={Boolean(selectedCategory?.amount_paise && !selectedCategory.is_amount_editable)} onChange={(event) => update('amount', event.target.value.replace(/\D/g, ''))} placeholder="Amount assigned by the academy" /></label></div><label>Payment method<select value={method} onChange={(event) => setMethod(event.target.value as 'upi' | 'bank_transfer')}><option value="bank_transfer">Bank transfer</option><option value="upi">QR code payment</option></select></label><button className="button button-dark" type="submit" disabled={state === 'saving'}>{state === 'saving' ? 'Preparing payment…' : `Continue to payment · ₹${amount.toLocaleString('en-IN')}`}</button>{state === 'error' && <p className="donate-error" role="alert">{message}</p>}<small className="donate-secure"><LockKeyhole size={13}/> Your payment is verified against the academy statement before approval.</small></form>}</div>;
}
