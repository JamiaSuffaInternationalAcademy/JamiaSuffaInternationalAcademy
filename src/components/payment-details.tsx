import { Landmark, QrCode } from 'lucide-react';
import CopyButton from '@/components/copy-button';
import type { PaymentConfig } from '@/lib/payment-config';

export default function PaymentDetails({ config, purpose }: { config: PaymentConfig; purpose: string }) {
  if (!config.is_published) return <p>Payment details are temporarily unavailable. Please contact the academy.</p>;
  const details = [
    { label: 'Account holder', value: config.account_holder_name, copy: true },
    { label: 'Account number', value: config.account_number, copy: true },
    { label: 'IFSC', value: config.ifsc_code, copy: true },
    { label: 'Branch', value: config.bank_branch, copy: false },
    { label: 'MMID', value: config.bank_mmid, copy: true },
    { label: 'Account type', value: config.bank_account_type, copy: false },
  ].filter((detail) => detail.value);
  return <>
    <h2>{purpose} payment details</h2>
    <p>Pay by bank transfer or QR code, then submit the payment reference (UTR) in the form.</p>
    {details.length > 0 && <section className="pay-panel">
      <h3><Landmark size={18} aria-hidden="true"/>Bank transfer</h3>
      <dl className="pay-detail-list">{details.map(({ label, value, copy }) => <div key={label}><dt>{label}</dt><dd>{value}</dd>{copy && value && <CopyButton value={value} label={label}/>}</div>)}</dl>
    </section>}
    {config.qr_code_url && <section className="pay-panel">
      <h3><QrCode size={18} aria-hidden="true"/>Scan the QR code</h3>
      <img className="donate-qr" src={config.qr_code_url} alt={`${purpose} payment QR code`} width={320} height={477}/>
    </section>}
  </>;
}
