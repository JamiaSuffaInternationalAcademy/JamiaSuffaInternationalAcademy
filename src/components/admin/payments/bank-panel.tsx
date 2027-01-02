'use client';

import { useState } from 'react';
import { ExternalLink, Save } from 'lucide-react';
import BankDetailsFields from '@/components/admin/bank-details-fields';
import { useConfirm } from '@/components/admin/confirm-dialog';
import { sendAdminRequest, type PaymentConfigForm, type PaymentKind } from '@/components/admin/payments/shared';
import ImageUploadField from '@/components/admin/image-upload-field';
import { useToast } from '@/components/admin/toast-provider';

const kinds = {
  fee: { endpoint: '/api/admin/fees', page: '/fee-payment', payers: 'Parents', intro: 'Parents pay fees using these details. Donations use their own details.' },
  donation: { endpoint: '/api/admin/donation-config', page: '/donate', payers: 'Donors', intro: 'Donors pay using these details. Fees use their own details.' },
};

export default function BankPanel({ kind, saved, onSaved }: { kind: PaymentKind; saved: PaymentConfigForm; onSaved: () => Promise<void> }) {
  const text = kinds[kind];
  const { toast } = useToast();
  const confirm = useConfirm();
  const [draft, setDraft] = useState<PaymentConfigForm | null>(null);
  const [saving, setSaving] = useState(false);
  const config = draft ?? saved;
  const changed = JSON.stringify(config) !== JSON.stringify(saved);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const confirmed = await confirm({ title: 'Publish these payment details?', message: `${text.payers} will be asked to pay into account ${config.account_number || '(none)'}, IFSC ${config.ifsc_code || '(none)'}${config.qr_code_url ? ', or by the QR code shown' : ''}. Check them against the bank passbook first.`, confirmLabel: 'Publish details' });
    if (!confirmed) return;
    setSaving(true);
    try {
      await sendAdminRequest(text.endpoint, 'PATCH', { action: 'config', ...config, is_published: true }, 'Payment details could not be saved.');
      await onSaved();
      setDraft(null);
      toast('Payment details published.', 'success');
    } catch (reason) {
      toast(reason instanceof Error ? reason.message : 'Payment details could not be saved.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return <section className="admin-card">
    <div className="admin-card-head"><div><h2>Bank account and QR code</h2><p className="admin-card-sub">{text.intro}</p></div><span className={`admin-status fee-state is-${saved.is_published ? 'verified' : 'awaiting'}`}>{saved.is_published ? 'Live on website' : 'Not published'}</span></div>
    <form className="admin-form fee-bank-form" onSubmit={(event) => void save(event)}>
      <BankDetailsFields values={config} onChange={(key, value) => setDraft({ ...config, [key]: value })}/>
      <ImageUploadField label="QR code" value={config.qr_code_url} onChange={(value) => setDraft((current) => { const base = current ?? saved; return { ...base, qr_code_url: value, qr_code_file_id: base.qr_code_url === value ? base.qr_code_file_id : '' }; })} onUploaded={(asset) => setDraft((current) => ({ ...(current ?? saved), qr_code_url: asset.url, qr_code_file_id: asset.fileId }))} accept="image/jpeg,image/png,image/webp" helper="JPG, PNG or WebP. Upload the largest, clearest QR image you have."/>
      <label className="admin-check"><input type="checkbox" checked={config.razorpay_enabled} onChange={(event) => setDraft({ ...config, razorpay_enabled: event.target.checked })}/> Enable Razorpay online payments</label>
      <div className="fee-bank-actions"><a className="admin-proof-link" href={text.page} target="_blank" rel="noreferrer">See the public page <ExternalLink size={14}/></a><div>{changed && <button type="button" className="admin-btn admin-btn-outline" disabled={saving} onClick={() => setDraft(null)}>Undo changes</button>}<button className="admin-btn admin-btn-primary" type="submit" disabled={saving || (saved.is_published && !changed)}><Save size={16}/>{saving ? 'Publishing…' : 'Publish details'}</button></div></div>
    </form>
  </section>;
}
