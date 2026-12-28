'use client';

import { useState } from 'react';
import { CheckCircle2, LockKeyhole } from 'lucide-react';
import { AMOUNT_HINT, cleanMobile, isValidAmount, MOBILE_HINT, MOBILE_PATTERN, NAME_HINT, NAME_PATTERN } from '@/lib/payment-fields';
import PaymentStep from '@/components/payment-step';
import PaymentMethodPicker, { type PaymentMethod } from '@/components/payment-method-picker';
import { FeeCategory } from '@/lib/fees';

type PaymentSession = { feePaymentId: string; checkoutRequestId: string; amount: number; qrCodeUrl: string };

export default function FeePaymentForm({ categories }: { categories: FeeCategory[] }) {
  const [category, setCategory] = useState(categories[0]?.slug ?? 'monthly-fees');
  const [form, setForm] = useState({ student_name: '', admission_number: '', student_class: '', guardian_name: '', guardian_email: '', guardian_mobile: '', amount: '', note: '' });
  const [method, setMethod] = useState<PaymentMethod>('bank_transfer');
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
    if (!isValidAmount(amount)) {
      setState('error');
      setMessage(AMOUNT_HINT);
      return;
    }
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

  return <div className="fee-form-card"><div className="fee-form-head"><span className="kicker">Secure fee desk</span><h2>Keep their learning <em>moving.</em></h2><p>{session ? 'Your details are saved. Make the payment, then submit the UTR.' : 'Submit the student and parent details first. Choose bank transfer or QR code payment.'}</p></div>{state === 'submitted' ? <div className="fee-success"><CheckCircle2 size={26}/><h3>{message}</h3><p>The academy team will match your UTR with the payment statement before issuing a receipt.</p></div> : session ? <PaymentStep amount={session.amount} method={method} qrCodeUrl={session.qrCodeUrl} transactionId={transactionId} onTransactionId={setTransactionId} proofFile={proofFile} onProofFile={setProofFile} saving={state === 'saving'} error={state === 'error' ? message : ''} onSubmit={submitPayment} onBack={changeDetails}/> : <form className="fee-form" onSubmit={startPayment}><h3 className="pay-section-title">Student details</h3><div className="fee-form-grid"><label className="is-wide">Student name<input required minLength={2} maxLength={120} pattern={NAME_PATTERN} title={NAME_HINT} value={form.student_name} onChange={(event) => update('student_name', event.target.value)} placeholder="Full name of the student" /></label><label>Enrolment number<input required maxLength={60} value={form.admission_number} onChange={(event) => update('admission_number', event.target.value)} placeholder="As on the fee card" /></label><label>Class / grade<input required maxLength={60} value={form.student_class} onChange={(event) => update('student_class', event.target.value)} placeholder="e.g. Class 6" /></label></div><h3 className="pay-section-title">Parent or guardian</h3><div className="fee-form-grid"><label>Name<input required maxLength={120} minLength={2} pattern={NAME_PATTERN} title={NAME_HINT} autoComplete="name" value={form.guardian_name} onChange={(event) => update('guardian_name', event.target.value)} placeholder="Parent or guardian name" /></label><label>Mobile number<input required type="tel" inputMode="numeric" pattern={MOBILE_PATTERN} title={MOBILE_HINT} autoComplete="tel" value={form.guardian_mobile} onChange={(event) => update('guardian_mobile', cleanMobile(event.target.value))} placeholder="10-digit mobile number" /></label><label className="is-wide"><span>Email <span className="field-optional">(optional)</span></span><input type="email" maxLength={254} autoComplete="email" value={form.guardian_email} onChange={(event) => update('guardian_email', event.target.value)} placeholder="you@example.com" /></label></div><h3 className="pay-section-title">Payment</h3><div className="fee-form-grid"><label>Fee type<select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label><label>Amount<span className="pay-amount"><span aria-hidden="true">₹</span><input required inputMode="numeric" aria-label="Amount in rupees" value={selectedCategory?.amount_paise && !selectedCategory.is_amount_editable ? String(amount) : form.amount} disabled={Boolean(selectedCategory?.amount_paise && !selectedCategory.is_amount_editable)} onChange={(event) => update('amount', event.target.value.replace(/\D/g, ''))} placeholder="Fee amount" /></span></label></div><PaymentMethodPicker value={method} onChange={setMethod}/><button className="button button-dark" type="submit" disabled={state === 'saving'}>{state === 'saving' ? 'Preparing payment…' : amount > 0 ? `Continue to payment · ₹${amount.toLocaleString('en-IN')}` : 'Continue to payment'}</button>{state === 'error' && <p className="donate-error" role="alert">{message}</p>}<small className="donate-secure"><LockKeyhole size={13}/> Your payment is verified against the academy statement before approval.</small></form>}</div>;
}
