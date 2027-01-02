'use client';

import { useCallback, useEffect, useState } from 'react';
import { Inbox, Loader2, RefreshCw, Search } from 'lucide-react';
import { useConfirm } from '@/components/admin/confirm-dialog';
import PaymentDialog from '@/components/admin/payments/payment-dialog';
import { methodName, paymentState, rupees, sendAdminRequest, shortDate, toRecord, type Donation, type FeePayment, type PaymentKind, type PaymentRecord, type PaymentView } from '@/components/admin/payments/shared';
import { useToast } from '@/components/admin/toast-provider';

type Counts = Record<PaymentView, number>;
type Result = { data?: (FeePayment | Donation)[]; total?: number; totalPages?: number; stats?: { verifiedAmount: number }; counts?: Counts; error?: string };

const PAGE_SIZE = 20;
const views: { value: PaymentView; label: string; empty: string }[] = [
  { value: 'review', label: 'To review', empty: 'Nothing is waiting for review.' },
  { value: 'awaiting', label: 'No UTR yet', empty: 'No payments are waiting for a UTR.' },
  { value: 'verified', label: 'Approved', empty: 'No payments have been approved yet.' },
  { value: 'failed', label: 'Rejected', empty: 'No payments have been rejected.' },
  { value: 'all', label: 'All', empty: '' },
];

const kinds = {
  fee: { endpoint: '/api/admin/fees', person: 'Student', purpose: 'Fee', search: 'Student, enrolment no., guardian, mobile or UTR', allCategories: 'All fee types', none: 'No fee payments have been submitted yet.' },
  donation: { endpoint: '/api/admin/donations', person: 'Donor', purpose: 'Donation', search: 'Donor name, mobile, email or UTR', allCategories: 'All categories', none: 'No donations have been submitted yet.' },
};

export default function PaymentsPanel({ kind, categories }: { kind: PaymentKind; categories: { slug: string; name: string }[] }) {
  const text = kinds[kind];
  const { toast } = useToast();
  const confirm = useConfirm();
  const [view, setView] = useState<PaymentView>('review');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<PaymentRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const closeDialog = useCallback(() => setSelected(null), []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE), search, category, view });
        const response = await fetch(`${text.endpoint}?${params}`, { cache: 'no-store', signal: controller.signal });
        const next = await response.json() as Result;
        if (!response.ok) throw new Error(next.error || 'Payments could not be loaded.');
        if (!controller.signal.aborted) setResult(next);
      } catch {
        if (!controller.signal.aborted) setError('Payments could not be loaded. Check your connection and try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [text.endpoint, page, search, category, view, reload]);

  const rows = (result?.data ?? []).map((row) => toRecord(kind, row));
  const total = result?.total ?? 0;
  const totalPages = result?.totalPages ?? 1;
  const filtered = Boolean(search || category);

  async function review(payment: PaymentRecord, status: 'verified' | 'failed') {
    const approve = status === 'verified';
    const confirmed = await confirm(approve
      ? { title: `Approve ${rupees(payment.amount_paise)}?`, message: `This issues a receipt for ${payment.title} with UTR ${payment.transaction_id}. It cannot be undone here.`, confirmLabel: 'Approve and issue receipt' }
      : { title: 'Reject this payment?', message: `${rupees(payment.amount_paise)} from ${payment.title} will be marked as rejected. It cannot be undone here.`, confirmLabel: 'Reject payment', tone: 'danger' });
    if (!confirmed) return;
    setSaving(true);
    try {
      const response = await sendAdminRequest(text.endpoint, 'PATCH', { id: payment.id, payment_status: status }, 'Payment could not be updated.');
      const receiptIssued = Boolean(response.data?.receipt_number && response.data?.receipt_token);
      toast(approve ? receiptIssued ? 'Payment approved and receipt issued.' : 'Payment approved, but its receipt is unavailable. Contact the administrator.' : 'Payment rejected.', approve && !receiptIssued ? 'error' : 'success');
      setSelected(null);
      if (approve) { setView('verified'); setPage(1); setReload((value) => value + 1); }
      else if (rows.length === 1 && page > 1) setPage(page - 1);
      else setReload((value) => value + 1);
    } catch (reason) {
      toast(reason instanceof Error ? reason.message : 'Payment could not be updated.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return <section className="admin-card fee-payments">
    <div className="fee-views" role="group" aria-label="Filter payments by status">{views.map((item) => <button type="button" key={item.value} className={view === item.value ? 'is-active' : ''} aria-pressed={view === item.value} onClick={() => { setView(item.value); setPage(1); }}><span>{item.label}</span><strong>{result?.counts ? result.counts[item.value].toLocaleString('en-IN') : '–'}</strong></button>)}</div>
    <div className="fee-filters">
      <label className="admin-search-field"><Search size={16} aria-hidden="true"/><input type="search" aria-label="Search payments" placeholder={text.search} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }}/></label>
      <label className="admin-select-field"><select aria-label={text.allCategories} value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}><option value="">{text.allCategories}</option>{categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>
      <button type="button" className="admin-btn admin-btn-outline" disabled={loading} onClick={() => setReload((value) => value + 1)}><RefreshCw size={15} className={loading ? 'admin-spin' : ''}/>Refresh</button>
    </div>
    {error ? <div className="admin-empty" role="alert"><p>{error}</p><button type="button" className="admin-btn admin-btn-outline" onClick={() => setReload((value) => value + 1)}>Try again</button></div>
      : !result ? <div className="admin-loading-inline"><Loader2 size={20} className="admin-spin"/>Loading payments…</div>
      : rows.length === 0 ? <div className="admin-empty"><Inbox size={28} aria-hidden="true"/><p>{filtered ? 'No payments match this search in the selected status.' : view === 'all' ? text.none : views.find((item) => item.value === view)?.empty}</p>{filtered && <button type="button" className="admin-btn admin-btn-outline" onClick={() => { setSearch(''); setCategory(''); setPage(1); }}>Clear search</button>}</div>
      : <div className={loading ? 'is-refreshing' : ''} aria-busy={loading}>
        <table className="admin-table fee-table">
          <thead><tr><th>{text.person}</th><th>{text.purpose}</th><th>Amount</th><th>UTR</th><th>Status</th><th><span className="admin-visually-hidden">Action</span></th></tr></thead>
          <tbody>{rows.map((row) => { const state = paymentState(row); return <tr key={row.id}>
            <td data-label={text.person}><strong>{row.title}</strong><small>{row.subtitle}</small></td>
            <td data-label={text.purpose}>{row.purpose}<small>{shortDate(row.created_at)}</small></td>
            <td data-label="Amount"><strong>{rupees(row.amount_paise)}</strong><small>{methodName(row.payment_method)}</small></td>
            <td data-label="UTR"><span className="fee-utr">{row.transaction_id || '—'}</span>{row.payment_proof_file_id && <small>Screenshot attached</small>}</td>
            <td data-label="Status"><span className={`admin-status fee-state is-${state.tone}`}>{state.label}</span>{row.receipt_number && <small>{row.receipt_number}</small>}</td>
            <td><button type="button" className={`admin-btn admin-btn-sm ${state.tone === 'review' ? 'admin-btn-primary' : 'admin-btn-outline'}`} onClick={() => setSelected(row)} aria-label={`${state.tone === 'review' ? 'Review' : 'View'} payment from ${row.title}`}>{state.tone === 'review' ? 'Review' : 'View'}</button>{row.receiptUrl && <a className="admin-btn admin-btn-sm admin-btn-outline" href={row.receiptUrl} aria-label={`Download receipt for ${row.title}`}>Receipt</a>}</td>
          </tr>; })}</tbody>
        </table>
        <div className="admin-pagination"><span>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(total, page * PAGE_SIZE)} of {total}</span>{totalPages > 1 && <div><button type="button" className="admin-btn admin-btn-sm admin-btn-outline" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>Previous</button><span className="admin-page-indicator">{page} / {totalPages}</span><button type="button" className="admin-btn admin-btn-sm admin-btn-outline" disabled={page >= totalPages || loading} onClick={() => setPage(page + 1)}>Next</button></div>}</div>
      </div>}
    {result?.stats && <p className="fee-total">Total approved so far: <strong>{rupees(result.stats.verifiedAmount)}</strong></p>}
    {selected && <PaymentDialog payment={selected} saving={saving} onClose={closeDialog} onReview={(payment, status) => void review(payment, status)}/>}
  </section>;
}
