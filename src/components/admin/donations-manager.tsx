'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download, Landmark, Loader2, ReceiptText, Tags } from 'lucide-react';
import CategoriesPanel, { type DonationCategory } from '@/components/admin/donations/categories-panel';
import BankPanel from '@/components/admin/payments/bank-panel';
import PaymentsPanel from '@/components/admin/payments/payments-panel';
import { toConfigForm, type PaymentConfigForm } from '@/components/admin/payments/shared';

<<<<<<< HEAD
type Donation = { id: string; donor_name: string | null; donor_email: string; donor_mobile: string; category_slug: string; amount_paise: number; payment_status: string; transaction_id: string | null; payment_proof_url: string | null; payment_proof_file_id: string | null; receipt_token: string | null; payment_method: string; receipt_number: string | null; donation_categories?: { name?: string } | null };
type DonationCategory = { slug: string; name: string; description: string; eligibility: string | null; suggested_amounts: number[]; is_visible: boolean; sort_order: number };
type DonationConfig = { account_holder_name: string; account_number: string; ifsc_code: string; bank_branch: string; bank_mmid: string; bank_account_type: string; qr_code_url: string; qr_code_file_id: string; is_published: boolean; razorpay_enabled: boolean };

const blankConfig: DonationConfig = { account_holder_name: '', account_number: '', ifsc_code: '', bank_branch: '', bank_mmid: '', bank_account_type: '', qr_code_url: '', qr_code_file_id: '', is_published: false, razorpay_enabled: false };
=======
type Tab = 'payments' | 'types' | 'bank';
type Settings = { config: PaymentConfigForm; categories: DonationCategory[] };

const tabs = [
  { value: 'payments', label: 'Donations', Icon: ReceiptText },
  { value: 'types', label: 'Categories', Icon: Tags },
  { value: 'bank', label: 'Bank and QR', Icon: Landmark },
] as const;

async function fetchSettings(signal?: AbortSignal): Promise<Settings> {
  const response = await fetch('/api/admin/donation-config', { cache: 'no-store', signal });
  const result = await response.json() as { payment?: Parameters<typeof toConfigForm>[0]; categories?: DonationCategory[]; error?: string };
  if (!response.ok) throw new Error(result.error || 'Donation settings could not be loaded.');
  return { config: toConfigForm(result.payment), categories: result.categories ?? [] };
}
>>>>>>> 96be7452adef1bebec4dd88ef470ba985978158d

export default function DonationsManager() {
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
    ? <section className="admin-card admin-empty" role="alert"><p>Donation settings could not be loaded.</p><button type="button" className="admin-btn admin-btn-outline" onClick={() => void refresh().catch(() => setFailed(true))}>Try again</button></section>
    : <section className="admin-card admin-loading-inline" role="status"><Loader2 size={20} className="admin-spin"/>Loading donation settings…</section>;

<<<<<<< HEAD
  useEffect(() => {
    const timer = window.setTimeout(() => void load().catch(() => { setMessage('Donations could not be loaded. Check your connection and try again.'); setLoading(false); }), 200);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function review(id: string, paymentStatus: 'verified' | 'failed') {
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch('/api/admin/donations', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, payment_status: paymentStatus }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Donation could not be updated.');
      toast(paymentStatus === 'verified' ? 'Donation approved and receipt issued.' : 'Donation rejected.', 'success');
      await load();
    } catch (error) { toast(error instanceof Error ? error.message : 'Donation could not be updated.', 'error'); } finally { setSaving(false); }
  }

  async function saveConfig(event: React.FormEvent) {
    event.preventDefault();
    if (!settingsLoaded.current) { toast('Donation settings have not loaded. Reload the page and try again.', 'error'); return; }
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch('/api/admin/donation-config', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...config, is_published: true }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Donation QR configuration could not be saved.');
      setConfig((current) => ({ ...current, is_published: true }));
      toast('Donation payment settings published.', 'success');
      await load();
    } catch (error) { toast(error instanceof Error ? error.message : 'Donation QR configuration could not be saved.', 'error'); } finally { setSaving(false); }
  }

  async function saveCategory(category: DonationCategory) {
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch('/api/admin/donation-categories', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(category) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Donation category could not be saved.');
      toast('Donation category saved.', 'success');
      await load();
    } catch (error) { toast(error instanceof Error ? error.message : 'Donation category could not be saved.', 'error'); } finally { setSaving(false); }
  }

  return <div className="admin-page donations-admin-page"><div className="admin-page-intro"><div><p className="admin-eyebrow">Donations & Support</p><h1>Give with confidence.</h1><p>Review contribution submissions, manage the bank details and QR code and issue receipts only after verification.</p></div><a className="admin-btn admin-btn-outline" href="/api/admin/donations/export"><Download size={15}/> Export CSV</a></div><section className="admin-card"><div className="admin-card-head"><div><h2>Donation bank details and QR code</h2><p className="admin-card-sub">Upload the QR destination used only for donations. Confirm the bank and QR destinations before publishing.</p></div></div>{settingsStatus === 'ready' ? <form className="admin-form" onSubmit={saveConfig}><BankDetailsFields values={config} onChange={(key, value) => setConfig((current) => ({ ...current, [key]: value }))}/><ImageUploadField label="Donation QR code" value={config.qr_code_url} onChange={(value) => setConfig((current) => ({ ...current, qr_code_url: value, qr_code_file_id: current.qr_code_url === value ? current.qr_code_file_id : '' }))} onUploaded={(asset) => setConfig((current) => ({ ...current, qr_code_url: asset.url, qr_code_file_id: asset.fileId }))} accept="image/jpeg,image/png,image/webp" helper="Upload a JPG, PNG or WebP QR image through ImageKit."/><label className="admin-check"><input type="checkbox" checked={config.razorpay_enabled} onChange={(event) => setConfig((current) => ({ ...current, razorpay_enabled: event.target.checked }))}/> Enable Razorpay online donations</label><button className="admin-btn admin-btn-primary" type="submit" disabled={saving}>Publish donation payment settings</button></form> : <p className="admin-field-hint" role={settingsStatus === 'error' ? 'alert' : 'status'}>{settingsStatus === 'error' ? 'Donation payment settings could not be loaded. Reload the page to try again.' : 'Loading payment settings…'}</p>}</section><section className="admin-card donation-category-admin-card"><div className="admin-card-head"><div><h2>Donation categories</h2><p className="admin-card-sub">Manage Zakat, Sadaqah and General Donation visibility and suggested amounts.</p></div></div><div className="donation-category-admin-list">{categories.filter((category) => ['zakat', 'sadaqah', 'general'].includes(category.slug)).map((category) => <div className="donation-category-admin-row" key={category.slug}><div><strong>{category.name}</strong><small>{category.slug}</small></div><input aria-label={`${category.name} suggested amounts`} value={category.suggested_amounts.join(', ')} onChange={(event) => setCategories((current) => current.map((item) => item.slug === category.slug ? { ...item, suggested_amounts: event.target.value.split(',').map((value) => Number(value.trim())).filter((value) => Number.isInteger(value)) } : item))}/><label className="admin-check admin-check-inline"><span>Visible</span><input type="checkbox" checked={category.is_visible} onChange={(event) => setCategories((current) => current.map((item) => item.slug === category.slug ? { ...item, is_visible: event.target.checked } : item))}/></label><button type="button" className="admin-btn admin-btn-outline admin-btn-sm" disabled={saving} onClick={() => void saveCategory(category)}>Save</button></div>)}</div></section><div className="admin-mini-stats admin-mini-stats-3"><div><span className="is-gold"><ShieldCheck size={16}/></span><div><strong>{stats.verifiedCount}</strong><small>Verified donations</small></div></div><div><span className="is-gold">Rs</span><div><strong>Rs {(stats.verifiedAmount / 100).toLocaleString('en-IN')}</strong><small>Verified total</small></div></div><div><span><ShieldCheck size={16}/></span><div><strong>{rows.filter((row) => row.payment_status === 'pending').length}</strong><small>Pending on this page</small></div></div></div><section className="admin-card"><div className="admin-card-head"><div><h2>Contribution records</h2><p className="admin-card-sub">Review the UTR and optional payment proof before approval.</p></div><div className="admin-toolbar"><label className="admin-search-field"><Search size={15}/><input placeholder="Search donor or transaction" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }}/></label><label className="admin-select-field"><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">All statuses</option><option value="pending">Pending</option><option value="authorized">Authorized</option><option value="verified">Verified</option><option value="failed">Rejected</option><option value="refunded">Refunded</option><option value="cancelled">Cancelled</option></select></label></div></div><div className="admin-table-wrap">{loading ? <div className="admin-loading-inline">Loading donations...</div> : <table className="admin-table"><thead><tr><th>Donor</th><th>Category</th><th>Amount</th><th>Method</th><th>UTR</th><th>Proof</th><th>Status</th><th>Receipt</th><th/></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td><strong>{row.donor_name || 'Anonymous'}</strong><small>{row.donor_email}<br/>{row.donor_mobile}</small></td><td>{row.donation_categories?.name || row.category_slug}</td><td>Rs {(Number(row.amount_paise) / 100).toLocaleString('en-IN')}</td><td>{row.payment_method === 'upi' ? 'QR code' : row.payment_method === 'bank_transfer' ? 'Bank transfer' : row.payment_method}</td><td>{row.transaction_id || '—'}</td><td>{row.payment_proof_file_id ? <a className="admin-proof-link" href={`/api/admin/payment-proof?type=donation&id=${row.id}`} target="_blank" rel="noreferrer">View <ExternalLink size={13}/></a> : '—'}</td><td><span className={`admin-status is-${row.payment_status}`}>{row.payment_status === 'failed' ? 'rejected' : row.payment_status}</span></td><td>{row.receipt_number && row.receipt_token && row.payment_status === 'verified' ? <a className="admin-proof-link" href={`/api/donations/receipt?donationId=${row.id}&token=${row.receipt_token}`}>{row.receipt_number}</a> : row.receipt_number || '—'}</td><td>{row.payment_status === 'pending' && row.payment_method !== 'razorpay' && <div className="admin-review-actions"><button type="button" className="admin-btn admin-btn-sm admin-btn-primary" disabled={saving || !row.transaction_id} onClick={() => void review(row.id, 'verified')}><Check size={13}/> Approve</button><button type="button" className="admin-btn admin-btn-sm admin-btn-outline" disabled={saving} onClick={() => void review(row.id, 'failed')}><X size={13}/> Reject</button></div>}</td></tr>)}</tbody></table>}{!loading && <div className="admin-pagination"><span>Page {page} of {totalPages}</span><div><button type="button" className="admin-btn admin-btn-sm admin-btn-outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><button type="button" className="admin-btn admin-btn-sm admin-btn-outline" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next</button></div></div>}</div></section>{message && <p className="admin-save-success" role="status">{message}</p>}</div>;
=======
  // Panels stay mounted so unsaved edits and filters survive a tab change.
  return <div className="admin-page donations-admin-page">
    <div className="admin-page-intro"><div><h2>Donations</h2><p>Check each UTR against the bank statement, then approve it to issue the receipt.</p></div><a className="admin-btn admin-btn-outline" href="/api/admin/donations/export"><Download size={16}/>Export CSV</a></div>
    <div className="admin-tabs fee-tabs" role="group" aria-label="Donation management sections">{tabs.map(({ value, label, Icon }) => <button type="button" key={value} className={tab === value ? 'is-active' : ''} aria-pressed={tab === value} onClick={() => setTab(value)}><Icon size={16} aria-hidden="true"/>{label}</button>)}</div>
    <div hidden={tab !== 'payments'}><PaymentsPanel kind="donation" categories={settings?.categories ?? []}/></div>
    <div hidden={tab !== 'types'}>{settings ? <CategoriesPanel categories={settings.categories} onSaved={refresh}/> : waiting}</div>
    <div hidden={tab !== 'bank'}>{settings ? <BankPanel kind="donation" saved={settings.config} onSaved={refresh}/> : waiting}</div>
  </div>;
>>>>>>> 96be7452adef1bebec4dd88ef470ba985978158d
}
