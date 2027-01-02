'use client';

import { useState } from 'react';
import { CheckCircle2, LockKeyhole } from 'lucide-react';
import { AMOUNT_HINT, cleanMobile, isValidAmount, MOBILE_HINT, MOBILE_PATTERN, NAME_HINT, NAME_PATTERN } from '@/lib/payment-fields';
import PaymentStep from '@/components/payment-step';
import PaymentMethodPicker, { type PaymentMethod } from '@/components/payment-method-picker';
import { FeeCategory } from '@/lib/fees';
import { openCheckout } from '@/lib/payments/checkout';

type PaymentSession = { feePaymentId: string; checkoutRequestId: string; amount: number; qrCodeUrl: string; online?: { key: string; orderId: string; amount: number } };
type Confirmation = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type PendingConfirmation = { id: string; checkoutRequestId: string; confirmation: Confirmation };

export default function FeePaymentForm({ categories, onlineEnabled }: { categories: FeeCategory[]; onlineEnabled: boolean }) {
  const [category, setCategory] = useState(categories[0]?.slug ?? 'monthly-fees');
  const [form, setForm] = useState({ student_name: '', admission_number: '', student_class: '', guardian_name: '', guardian_email: '', guardian_mobile: '', amount: '', note: '' });
<<<<<<< HEAD
  const [method, setMethod] = useState<'upi' | 'bank_transfer' | 'razorpay'>('bank_transfer');
=======
  const [method, setMethod] = useState<PaymentMethod>('bank_transfer');
>>>>>>> 96be7452adef1bebec4dd88ef470ba985978158d
  const [transactionId, setTransactionId] = useState('');
  const [assignmentCode, setAssignmentCode] = useState('');
  const [confirmation, setConfirmation] = useState<PendingConfirmation | null>(null);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [session, setSession] = useState<PaymentSession | null>(null);
  const [state, setState] = useState<'idle' | 'saving' | 'submitted' | 'online-success' | 'confirming' | 'error'>('idle');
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
      const response = await fetch('/api/fee-payments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, category, amount, checkout_request_id: checkoutRequestId, method, fee_assignment_id: assignmentCode }) });
      const result = await response.json() as { error?: string } & Partial<PaymentSession>;
      if (!response.ok || !result.feePaymentId || !result.checkoutRequestId || (method === 'upi' && !result.qrCodeUrl) || result.amount === undefined) throw new Error(result.error || 'Fee payment could not be started.');
      if (method === 'razorpay') {
        if (!result.online) throw new Error('Online payment is unavailable. Please contact the academy.');
        const completed = await openCheckout({ ...result.online, name: form.guardian_name, email: form.guardian_email, mobile: form.guardian_mobile });
        const pending = { id: result.feePaymentId, checkoutRequestId: result.checkoutRequestId, confirmation: completed };
        setConfirmation(pending);
        try { await verifyPayment(pending); } catch (error) { setState('confirming'); setMessage(error instanceof Error ? error.message : 'Payment confirmation could not be checked.'); }
      } else {
        setSession({ feePaymentId: result.feePaymentId, checkoutRequestId: result.checkoutRequestId, amount: result.amount, qrCodeUrl: result.qrCodeUrl ?? '' });
        setState('idle');
      }
    } catch (error) {
      setState('error');
      setMessage(error instanceof Error ? error.message : 'Please try again.');
    }
  }

  async function verifyPayment(pending: PendingConfirmation) {
    setState('saving');
    const response = await fetch('/api/razorpay/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'fee', id: pending.id, checkoutRequestId: pending.checkoutRequestId, ...pending.confirmation }) });
    const result = await response.json() as { error?: string; status?: string; receipt?: string | null };
    if (!response.ok) throw new Error(result.error || 'Payment confirmation could not be checked.');
    if (result.status === 'verified') { setReceipt(result.receipt ?? null); setState('online-success'); setMessage('Your fee payment was received.'); }
    else { setState('confirming'); setMessage(result.status === 'refunded' ? 'This payment was refunded. Please contact the academy.' : result.status === 'failed' ? 'This payment failed. Please contact the academy before making another attempt.' : 'Your payment is awaiting confirmation. Check its status before paying again.'); }
  }

  async function retryConfirmation() {
    if (!confirmation) return;
    try { await verifyPayment(confirmation); }
    catch (error) { setState('confirming'); setMessage(error instanceof Error ? error.message : 'Payment confirmation could not be checked.'); }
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

<<<<<<< HEAD
  return <div className="fee-form-card"><div className="fee-form-head"><span className="kicker">Secure fee desk</span><h2>Keep their learning <em>moving.</em></h2><p>Submit the student and parent details first. Choose an available payment method.</p></div>{state === 'online-success' ? <div className="fee-success"><CheckCircle2 size={26}/><h3>{message}</h3>{receipt && <a className="button button-dark" href={receipt}>Download receipt</a>}</div> : state === 'confirming' || (state === 'saving' && confirmation) ? <div className="fee-success"><h3>Checking your payment</h3><p role="status">{message}</p><button className="button button-dark" type="button" disabled={state === 'saving'} onClick={() => void retryConfirmation()}>{state === 'saving' ? 'Checking...' : 'Check payment status'}</button></div> : state === 'submitted' ? <div className="fee-success"><CheckCircle2 size={26}/><h3>{message}</h3><p>The academy team will match your UTR with the payment statement before issuing a receipt.</p></div> : session ? <div className="qr-payment-step"><div className="qr-payment-heading"><QrCode size={22}/><div><strong>Transfer ₹{session.amount.toLocaleString('en-IN')}</strong><span>Complete the transfer, then submit the UTR below.</span></div></div>{method === 'upi' && <img className="fee-payment-qr" src={session.qrCodeUrl} alt="Fee payment QR code" width={240} height={240}/>}<form className="fee-form qr-payment-form" onSubmit={submitPayment}><label>Transaction reference / UTR<input required value={transactionId} onChange={(event) => setTransactionId(event.target.value)} placeholder="Enter the reference from your payment app" /></label><label>Payment proof <span className="field-optional">(optional)</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setProofFile(event.target.files?.[0] ?? null)} /></label><button className="button button-dark" type="submit" disabled={state === 'saving'}>{state === 'saving' ? 'Submitting…' : 'Submit payment for verification'}</button>{state === 'error' && <p className="donate-error" role="alert">{message}</p>}</form><button type="button" className="payment-change-button" onClick={changeDetails}>Change payment details</button></div> : <form className="fee-form" onSubmit={startPayment}><div className="fee-section-label">Student details</div><div className="fee-form-grid"><label>Student name<input required value={form.student_name} onChange={(event) => update('student_name', event.target.value)} /></label><label>Admission number<input required value={form.admission_number} onChange={(event) => update('admission_number', event.target.value)} /></label><label>Class / grade<input required value={form.student_class} onChange={(event) => update('student_class', event.target.value)} placeholder="e.g. Class 6" /></label><label>Fee type<select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label></div><div className="fee-section-label">Parent or guardian</div><div className="fee-form-grid"><label>Name<input required value={form.guardian_name} onChange={(event) => update('guardian_name', event.target.value)} /></label><label>Email<input type="email" required value={form.guardian_email} onChange={(event) => update('guardian_email', event.target.value)} /></label><label>Mobile number<input required value={form.guardian_mobile} onChange={(event) => update('guardian_mobile', event.target.value)} /></label><label>Amount (INR)<input required inputMode="numeric" value={method === 'razorpay' ? '' : selectedCategory?.amount_paise && !selectedCategory.is_amount_editable ? String(amount) : form.amount} disabled={method === 'razorpay' || Boolean(selectedCategory?.amount_paise && !selectedCategory.is_amount_editable)} onChange={(event) => update('amount', event.target.value.replace(/\D/g, ''))} placeholder={method === 'razorpay' ? 'Confirmed from your assignment' : 'Amount assigned by the academy'} /></label></div><label>Payment method<select value={method} onChange={(event) => setMethod(event.target.value as 'upi' | 'bank_transfer' | 'razorpay')}><option value="bank_transfer">Bank transfer</option><option value="upi">QR code payment</option>{onlineEnabled && <option value="razorpay">Online Payment (UPI, Cards &amp; Net Banking)</option>}</select></label>{method === 'razorpay' && <label>Fee assignment code<input required value={assignmentCode} onChange={(event) => setAssignmentCode(event.target.value)} placeholder="Code provided by the academy" /></label>}<button className="button button-dark" type="submit" disabled={state === 'saving'}>{state === 'saving' ? 'Preparing payment…' : method === 'razorpay' ? 'Continue to online payment' : `Continue to payment · ₹${amount.toLocaleString('en-IN')}`}</button>{state === 'error' && <p className="donate-error" role="alert">{message}</p>}<small className="donate-secure"><LockKeyhole size={13}/> {method === 'razorpay' ? 'Your assigned amount will be shown in Checkout.' : 'Your payment is verified against the academy statement before approval.'}</small></form>}</div>;
=======
  return <div className="fee-form-card"><div className="fee-form-head"><span className="kicker">Secure fee desk</span><h2>Keep their learning <em>moving.</em></h2><p>{session ? 'Your details are saved. Make the payment, then submit the UTR.' : 'Submit the student and parent details first. Choose bank transfer or QR code payment.'}</p></div>{state === 'submitted' ? <div className="fee-success"><CheckCircle2 size={26}/><h3>{message}</h3><p>The academy team will match your UTR with the payment statement before issuing a receipt.</p></div> : session ? <PaymentStep amount={session.amount} method={method} qrCodeUrl={session.qrCodeUrl} transactionId={transactionId} onTransactionId={setTransactionId} proofFile={proofFile} onProofFile={setProofFile} saving={state === 'saving'} error={state === 'error' ? message : ''} onSubmit={submitPayment} onBack={changeDetails}/> : <form className="fee-form" onSubmit={startPayment}><h3 className="pay-section-title">Student details</h3><div className="fee-form-grid"><label className="is-wide">Student name<input required minLength={2} maxLength={120} pattern={NAME_PATTERN} title={NAME_HINT} value={form.student_name} onChange={(event) => update('student_name', event.target.value)} placeholder="Full name of the student" /></label><label>Enrolment number<input required maxLength={60} value={form.admission_number} onChange={(event) => update('admission_number', event.target.value)} placeholder="As on the fee card" /></label><label>Class / grade<input required maxLength={60} value={form.student_class} onChange={(event) => update('student_class', event.target.value)} placeholder="e.g. Class 6" /></label></div><h3 className="pay-section-title">Parent or guardian</h3><div className="fee-form-grid"><label>Name<input required maxLength={120} minLength={2} pattern={NAME_PATTERN} title={NAME_HINT} autoComplete="name" value={form.guardian_name} onChange={(event) => update('guardian_name', event.target.value)} placeholder="Parent or guardian name" /></label><label>Mobile number<input required type="tel" inputMode="numeric" pattern={MOBILE_PATTERN} title={MOBILE_HINT} autoComplete="tel" value={form.guardian_mobile} onChange={(event) => update('guardian_mobile', cleanMobile(event.target.value))} placeholder="10-digit mobile number" /></label><label className="is-wide"><span>Email <span className="field-optional">(optional)</span></span><input type="email" maxLength={254} autoComplete="email" value={form.guardian_email} onChange={(event) => update('guardian_email', event.target.value)} placeholder="you@example.com" /></label></div><h3 className="pay-section-title">Payment</h3><div className="fee-form-grid"><label>Fee type<select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label><label>Amount<span className="pay-amount"><span aria-hidden="true">₹</span><input required inputMode="numeric" aria-label="Amount in rupees" value={selectedCategory?.amount_paise && !selectedCategory.is_amount_editable ? String(amount) : form.amount} disabled={Boolean(selectedCategory?.amount_paise && !selectedCategory.is_amount_editable)} onChange={(event) => update('amount', event.target.value.replace(/\D/g, ''))} placeholder="Fee amount" /></span></label></div><PaymentMethodPicker value={method} onChange={setMethod}/><button className="button button-dark" type="submit" disabled={state === 'saving'}>{state === 'saving' ? 'Preparing payment…' : amount > 0 ? `Continue to payment · ₹${amount.toLocaleString('en-IN')}` : 'Continue to payment'}</button>{state === 'error' && <p className="donate-error" role="alert">{message}</p>}<small className="donate-secure"><LockKeyhole size={13}/> Your payment is verified against the academy statement before approval.</small></form>}</div>;
>>>>>>> 96be7452adef1bebec4dd88ef470ba985978158d
}
