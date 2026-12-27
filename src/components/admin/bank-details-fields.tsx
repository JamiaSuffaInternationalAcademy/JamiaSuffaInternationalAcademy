'use client';

type Props = { values: Record<string, string | boolean>; onChange: (key: string, value: string) => void };
const fields = [
  ['account_holder_name', 'Account holder'], ['account_number', 'Account number'],
  ['ifsc_code', 'IFSC'], ['bank_branch', 'Branch'], ['bank_mmid', 'MMID'],
  ['bank_account_type', 'Account type'],
];
export default function BankDetailsFields({ values, onChange }: Props) {
  return <div className="admin-form-grid">{fields.map(([key, label]) => <label className="admin-field" key={key}><span className="admin-field-label">{label}</span><input value={String(values[key] ?? '')} onChange={(event) => onChange(key, event.target.value)}/></label>)}</div>;
}
