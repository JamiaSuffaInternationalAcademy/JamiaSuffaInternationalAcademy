import { CreditCard, Landmark, QrCode } from 'lucide-react';

export type PaymentMethod = 'upi' | 'bank_transfer' | 'razorpay';

const methods = [
  { value: 'bank_transfer', title: 'Bank transfer', hint: 'NEFT, IMPS or net banking', Icon: Landmark },
  { value: 'upi', title: 'QR code', hint: 'Scan with any UPI app', Icon: QrCode },
  { value: 'razorpay', title: 'Online payment', hint: 'UPI, cards and net banking', Icon: CreditCard },
] as const;

export default function PaymentMethodPicker({ value, onChange, onlineEnabled }: { value: PaymentMethod; onChange: (method: PaymentMethod) => void; onlineEnabled: boolean }) {
  return <fieldset className="pay-methods"><legend>Payment method</legend><div>{methods.filter((item) => item.value !== 'razorpay' || onlineEnabled).map(({ value: method, title, hint, Icon }) => <label className="pay-method" key={method}><input type="radio" name="payment-method" value={method} checked={value === method} onChange={() => onChange(method)}/><Icon size={21} aria-hidden="true"/><span><strong>{title}</strong><small>{hint}</small></span></label>)}</div></fieldset>;
}
