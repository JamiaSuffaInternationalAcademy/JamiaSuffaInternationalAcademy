import { Landmark, QrCode } from 'lucide-react';

export type PaymentMethod = 'upi' | 'bank_transfer';

const methods = [
  { value: 'bank_transfer', title: 'Bank transfer', hint: 'NEFT, IMPS or net banking', Icon: Landmark },
  { value: 'upi', title: 'QR code', hint: 'Scan with any UPI app', Icon: QrCode },
] as const;

export default function PaymentMethodPicker({ value, onChange }: { value: PaymentMethod; onChange: (method: PaymentMethod) => void }) {
  return <fieldset className="pay-methods"><legend>Payment method</legend><div>{methods.map(({ value: method, title, hint, Icon }) => <label className="pay-method" key={method}><input type="radio" name="payment-method" value={method} checked={value === method} onChange={() => onChange(method)}/><Icon size={21} aria-hidden="true"/><span><strong>{title}</strong><small>{hint}</small></span></label>)}</div></fieldset>;
}
