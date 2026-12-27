import type { PaymentConfig } from '@/lib/payment-config';

export default function PaymentDetails({ config, purpose }: { config: PaymentConfig; purpose: string }) {
  if (!config.is_published) return <p>Payment details are temporarily unavailable. Please contact the academy.</p>;
  const details = [
    ['Account holder', config.account_holder_name], ['Account number', config.account_number],
    ['IFSC', config.ifsc_code], ['Branch', config.bank_branch],
    ['MMID', config.bank_mmid], ['Account type', config.bank_account_type],
  ];
  return <><h2>{purpose} payment details</h2><p>Choose a bank transfer or scan the QR code. Submit the payment reference after transferring.</p><div className="donate-detail-list">{details.map(([label, value]) => value && <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>{config.qr_code_url && <img className="donate-qr" src={config.qr_code_url} alt={`${purpose} payment QR code`} width={220} height={220}/>}</>;
}
