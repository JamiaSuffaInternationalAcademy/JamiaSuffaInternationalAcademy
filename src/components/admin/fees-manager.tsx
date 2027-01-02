'use client';

<<<<<<< HEAD
import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Download, ExternalLink, Loader2, Search, Save, ShieldCheck, X } from 'lucide-react';
import ImageUploadField from '@/components/admin/image-upload-field';
import BankDetailsFields from '@/components/admin/bank-details-fields';
import FeeAssignments from '@/components/admin/fee-assignments';
import { useToast } from '@/components/admin/toast-provider';

type FeeCategory = { slug: string; name: string; description: string; fee_type: string; amount_paise: number | null; is_amount_editable: boolean; is_visible: boolean; sort_order: number };
type FeePayment = { id: string; receipt_number: string | null; student_name: string; admission_number: string; student_class: string; guardian_name: string; guardian_email: string; guardian_mobile: string; fee_category_slug: string; amount_paise: number; payment_status: string; transaction_id: string | null; payment_proof_url: string | null; payment_proof_file_id: string | null; receipt_token: string | null; payment_method: string; fee_categories?: { name?: string } | null };
type FeeConfig = { account_holder_name: string; account_number: string; ifsc_code: string; bank_branch: string; bank_mmid: string; bank_account_type: string; qr_code_url: string; qr_code_file_id: string; is_published: boolean; razorpay_enabled: boolean };

const blankConfig: FeeConfig = { account_holder_name: '', account_number: '', ifsc_code: '', bank_branch: '', bank_mmid: '', bank_account_type: '', qr_code_url: '', qr_code_file_id: '', is_published: false, razorpay_enabled: false };
const statuses = ['pending', 'authorized', 'verified', 'failed', 'refunded', 'cancelled'];
=======
import { useCallback, useEffect, useState } from 'react';
import { Download, Landmark, Loader2, ReceiptText, Tags } from 'lucide-react';
import CategoriesPanel from '@/components/admin/fees/categories-panel';
import type { FeeCategory } from '@/components/admin/fees/shared';
import BankPanel from '@/components/admin/payments/bank-panel';
import PaymentsPanel from '@/components/admin/payments/payments-panel';
import { toConfigForm, type PaymentConfigForm } from '@/components/admin/payments/shared';

type Tab = 'payments' | 'types' | 'bank';
type Settings = { config: PaymentConfigForm; categories: FeeCategory[] };

const tabs = [
  { value: 'payments', label: 'Payments', Icon: ReceiptText },
  { value: 'types', label: 'Fee types', Icon: Tags },
  { value: 'bank', label: 'Bank and QR', Icon: Landmark },
] as const;

async function fetchSettings(signal?: AbortSignal): Promise<Settings> {
  const response = await fetch('/api/admin/fees?settings=1', { cache: 'no-store', signal });
  const result = await response.json() as { config?: Parameters<typeof toConfigForm>[0]; categories?: FeeCategory[]; error?: string };
  if (!response.ok) throw new Error(result.error || 'Fee settings could not be loaded.');
  return { config: toConfigForm(result.config), categories: result.categories ?? [] };
}
>>>>>>> 96be7452adef1bebec4dd88ef470ba985978158d

export default function FeesManager() {
  const [tab, setTab] = useState<Tab>('payments');
  const [settings, setSettings] = useState<Settings | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchSettings(controller.signal).then(setSettings).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);

  const refresh = useCallback(async () => { setSettings(await fetchSettings()); setFailed(false); }, []);
  const waiting = failed
    ? <section className="admin-card admin-empty" role="alert"><p>Fee settings could not be loaded.</p><button type="button" className="admin-btn admin-btn-outline" onClick={() => void refresh().catch(() => setFailed(true))}>Try again</button></section>
    : <section className="admin-card admin-loading-inline" role="status"><Loader2 size={20} className="admin-spin"/>Loading fee settings…</section>;

<<<<<<< HEAD
  useEffect(() => { const timer = window.setTimeout(() => void load().catch(() => { setMessage('Fee payments could not be loaded. Check your connection and try again.'); setLoading(false); }), 150); return () => window.clearTimeout(timer); }, [load]);

  async function saveConfig(event: React.FormEvent) {
    event.preventDefault();
    if (!settingsLoaded.current) { toast('Fee settings have not loaded. Reload the page and try again.', 'error'); return; }
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch('/api/admin/fees', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'config', ...config, is_published: true }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Fee QR configuration could not be saved.');
      setConfig((current) => ({ ...current, is_published: true }));
      toast('Fee payment settings published.', 'success');
      await load();
    } catch (error) { toast(error instanceof Error ? error.message : 'Fee payment settings could not be saved.', 'error'); } finally { setSaving(false); }
  }

  async function saveCategory(category: FeeCategory) {
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch('/api/admin/fees', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'category', ...category }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Fee category could not be saved.');
      toast('Fee category saved.', 'success');
      await load();
    } catch (error) { toast(error instanceof Error ? error.message : 'Fee category could not be saved.', 'error'); } finally { setSaving(false); }
  }

  async function review(id: string, paymentStatus: 'verified' | 'failed') {
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch('/api/admin/fees', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'payment', id, payment_status: paymentStatus }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Fee payment could not be updated.');
      toast(paymentStatus === 'verified' ? 'Fee payment approved and receipt issued.' : 'Fee payment rejected.', 'success');
      await load();
    } catch (error) { toast(error instanceof Error ? error.message : 'Fee payment could not be updated.', 'error'); } finally { setSaving(false); }
  }

  return <div className="admin-page fee-admin-page"><div className="admin-page-intro"><div><p className="admin-eyebrow">Fee Management</p><h1>Keep fee records clear.</h1><p>Review fee submissions, manage the bank details and QR code and issue receipts only after verification.</p></div><a className="admin-btn admin-btn-outline" href="/api/admin/fees/export"><Download size={15}/> Export CSV</a></div><div className="admin-mini-stats admin-mini-stats-3"><div><span className="is-gold"><ShieldCheck size={16}/></span><div><strong>{stats.verifiedCount}</strong><small>Verified fee payments</small></div></div><div><span className="is-gold">₹</span><div><strong>₹{(stats.verifiedAmount / 100).toLocaleString('en-IN')}</strong><small>Verified fee total</small></div></div><div><span><ShieldCheck size={16}/></span><div><strong>{total}</strong><small>Matching records</small></div></div></div><section className="admin-card"><div className="admin-card-head"><div><h2>Fee payment bank details and QR code</h2><p className="admin-card-sub">Upload the QR destination used only for fee payments. Confirm the bank and QR destinations before publishing.</p></div></div>{settingsStatus === 'ready' ? <form className="admin-form" onSubmit={saveConfig}><BankDetailsFields values={config} onChange={(key, value) => setConfig((current) => ({ ...current, [key]: value }))}/><ImageUploadField label="Fee payment QR code" value={config.qr_code_url} onChange={(value) => setConfig((current) => ({ ...current, qr_code_url: value, qr_code_file_id: current.qr_code_url === value ? current.qr_code_file_id : '' }))} onUploaded={(asset) => setConfig((current) => ({ ...current, qr_code_url: asset.url, qr_code_file_id: asset.fileId }))} accept="image/jpeg,image/png,image/webp" helper="Upload a JPG, PNG or WebP QR image through ImageKit."/><label className="admin-check"><input type="checkbox" checked={config.razorpay_enabled} onChange={(event) => setConfig((current) => ({ ...current, razorpay_enabled: event.target.checked }))}/> Enable Razorpay online fee payments</label><button className="admin-btn admin-btn-primary" type="submit" disabled={saving}><Save size={15}/> Publish fee payment settings</button></form> : <p className="admin-field-hint" role={settingsStatus === 'error' ? 'alert' : 'status'}>{settingsStatus === 'error' ? 'Fee payment settings could not be loaded. Reload the page to try again.' : 'Loading payment settings…'}</p>}</section><FeeAssignments categories={categories}/><section className="admin-card"><div className="admin-card-head"><div><h2>Fee categories</h2><p className="admin-card-sub">Set a fixed amount or allow the parent to enter the amount assigned by the academy.</p></div></div><div className="fee-category-admin-list">{categories.map((category, index) => <div className="fee-category-admin-row" key={category.slug}><div><strong>{category.name}</strong><small>{category.slug}</small></div><select value={category.fee_type} onChange={(event) => setCategories((current) => current.map((item) => item.slug === category.slug ? { ...item, fee_type: event.target.value } : item))}><option value="monthly">Monthly</option><option value="admission">Admission</option><option value="academic">Academic</option><option value="other">Other</option></select><input aria-label={`${category.name} amount`} inputMode="numeric" placeholder="Custom amount" value={category.amount_paise ? String(category.amount_paise / 100) : ''} onChange={(event) => setCategories((current) => current.map((item) => item.slug === category.slug ? { ...item, amount_paise: event.target.value ? Number(event.target.value) * 100 : null } : item))}/><label className="admin-check admin-check-inline"><span>Editable</span><input type="checkbox" checked={category.is_amount_editable} onChange={(event) => setCategories((current) => current.map((item) => item.slug === category.slug ? { ...item, is_amount_editable: event.target.checked } : item))}/></label><button type="button" className="admin-btn admin-btn-outline admin-btn-sm" disabled={saving} onClick={() => void saveCategory(category)}>Save</button>{index < categories.length - 1 && <span className="fee-category-divider"/>}</div>)}</div></section><section className="admin-card"><div className="admin-card-head"><div><h2>Fee payment records</h2><p className="admin-card-sub">Review the UTR and optional payment proof before approval.</p></div><div className="admin-toolbar"><label className="admin-search-field"><Search size={15}/><input placeholder="Search student, admission or guardian" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }}/></label><label className="admin-select-field"><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">All statuses</option>{statuses.map((value) => <option key={value} value={value}>{value === 'failed' ? 'Failed / rejected' : value}</option>)}</select></label></div></div>{loading ? <div className="admin-loading-inline"><Loader2 size={20} className="admin-spin"/>Loading fee payments…</div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Student</th><th>Guardian</th><th>Fee</th><th>Amount</th><th>Method</th><th>UTR</th><th>Proof</th><th>Status</th><th>Receipt</th><th/></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td><strong>{row.student_name}</strong><small>{row.admission_number} · {row.student_class}</small></td><td><strong>{row.guardian_name}</strong><small>{row.guardian_email}<br/>{row.guardian_mobile}</small></td><td>{row.fee_categories?.name || row.fee_category_slug}</td><td>₹{(Number(row.amount_paise) / 100).toLocaleString('en-IN')}</td><td>{row.payment_method === 'upi' ? 'QR code' : row.payment_method === 'bank_transfer' ? 'Bank transfer' : row.payment_method}</td><td>{row.transaction_id || '—'}</td><td>{row.payment_proof_file_id ? <a className="admin-proof-link" href={`/api/admin/payment-proof?type=fee&id=${row.id}`} target="_blank" rel="noreferrer">View <ExternalLink size={13}/></a> : '—'}</td><td><span className={`admin-status is-${row.payment_status}`}>{row.payment_status === 'failed' && row.payment_method !== 'razorpay' ? 'rejected' : row.payment_status}</span></td><td>{row.receipt_number && row.receipt_token && row.payment_status === 'verified' ? <a className="admin-proof-link" href={`/api/fee-payments/receipt?feePaymentId=${row.id}&token=${row.receipt_token}`}>{row.receipt_number}</a> : row.receipt_number || '—'}</td><td>{row.payment_status === 'pending' && row.payment_method !== 'razorpay' && <div className="admin-review-actions"><button type="button" className="admin-btn admin-btn-sm admin-btn-primary" disabled={saving || !row.transaction_id} onClick={() => void review(row.id, 'verified')}><Check size={13}/> Approve</button><button type="button" className="admin-btn admin-btn-sm admin-btn-outline" disabled={saving} onClick={() => void review(row.id, 'failed')}><X size={13}/> Reject</button></div>}</td></tr>)}</tbody></table><div className="admin-pagination"><span>Showing {total ? (page - 1) * 20 + 1 : 0}–{Math.min(total, page * 20)} of {total}</span><div><button type="button" className="admin-btn admin-btn-sm admin-btn-outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><span className="admin-page-indicator">{page} / {totalPages}</span><button type="button" className="admin-btn admin-btn-sm admin-btn-outline" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next</button></div></div></div>}</section>{message && <p className="admin-save-success" role="status">{message}</p>}</div>;
=======
  // Panels stay mounted so unsaved edits and filters survive a tab change.
  return <div className="admin-page fee-admin-page">
    <div className="admin-page-intro"><div><h2>Fee payments</h2><p>Check each UTR against the bank statement, then approve it to issue the receipt.</p></div><a className="admin-btn admin-btn-outline" href="/api/admin/fees/export"><Download size={16}/>Export CSV</a></div>
    <div className="admin-tabs fee-tabs" role="group" aria-label="Fee management sections">{tabs.map(({ value, label, Icon }) => <button type="button" key={value} className={tab === value ? 'is-active' : ''} aria-pressed={tab === value} onClick={() => setTab(value)}><Icon size={16} aria-hidden="true"/>{label}</button>)}</div>
    <div hidden={tab !== 'payments'}><PaymentsPanel kind="fee" categories={settings?.categories ?? []}/></div>
    <div hidden={tab !== 'types'}>{settings ? <CategoriesPanel categories={settings.categories} onSaved={refresh}/> : waiting}</div>
    <div hidden={tab !== 'bank'}>{settings ? <BankPanel kind="fee" saved={settings.config} onSaved={refresh}/> : waiting}</div>
  </div>;
>>>>>>> 96be7452adef1bebec4dd88ef470ba985978158d
}
