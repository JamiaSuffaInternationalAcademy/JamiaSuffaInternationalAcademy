import { ArrowLeft } from 'lucide-react';
import CopyButton from '@/components/copy-button';
import type { PaymentMethod } from '@/components/payment-method-picker';
import PaymentProofField from '@/components/payment-proof-field';
import { cleanReference, REFERENCE_HINT, REFERENCE_PATTERN } from '@/lib/payment-fields';

type PaymentStepProps = {
  amount: number;
  method: PaymentMethod;
  qrCodeUrl: string;
  transactionId: string;
  onTransactionId: (value: string) => void;
  proofFile: File | null;
  onProofFile: (file: File | null) => void;
  saving: boolean;
  error: string;
  onSubmit: (event: React.FormEvent) => void;
  onBack: () => void;
};

export default function PaymentStep({ amount, method, qrCodeUrl, transactionId, onTransactionId, proofFile, onProofFile, saving, error, onSubmit, onBack }: PaymentStepProps) {
  return <div className="pay-step">
    <div className="pay-due">
      <div><span>{method === 'upi' ? 'Amount to pay by QR code' : 'Amount to transfer'}</span><strong>₹{amount.toLocaleString('en-IN')}</strong></div>
      <CopyButton value={String(amount)} label="amount"/>
    </div>
    <ol className="pay-guide">
      <li>{method === 'upi' ? 'Scan the QR code with any UPI app and pay the exact amount.' : 'Send the exact amount to the bank account shown on this page.'}</li>
      <li>Copy the UTR from your payment app or bank message.</li>
      <li>Enter it below so the academy can match your payment.</li>
    </ol>
    {method === 'upi' && <img className="donate-payment-qr" src={qrCodeUrl} alt="Payment QR code" width={320} height={477}/>}
    <form className="donate-form pay-step-form" onSubmit={onSubmit}>
      <label>Transaction reference / UTR<input required className="pay-reference" autoCapitalize="characters" autoComplete="off" spellCheck={false} pattern={REFERENCE_PATTERN} title={REFERENCE_HINT} aria-describedby="utr-hint" value={transactionId} onChange={(event) => onTransactionId(cleanReference(event.target.value))} placeholder="e.g. 412345678901" /><small id="utr-hint">10 to 22 letters and numbers. UPI references usually have 12 digits.</small></label>
      <PaymentProofField file={proofFile} onChange={onProofFile} disabled={saving}/>
      {error && <p className="donate-error" role="alert">{error}</p>}
      <button className="button button-dark" type="submit" disabled={saving}>{saving ? 'Submitting…' : 'Submit payment for verification'}</button>
    </form>
    <button type="button" className="pay-back" onClick={onBack} disabled={saving}><ArrowLeft size={17} aria-hidden="true"/>Change payment details</button>
  </div>;
}
