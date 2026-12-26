'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  GraduationCap,
  Inbox,
  Loader2,
  Mail,
  MailOpen,
  MessageSquareText,
  Phone,
  RefreshCw,
  Save,
  Search,
  StickyNote,
  Trash2,
} from 'lucide-react';
import {
  ADMISSION_STATUSES,
  ALL_STATUSES,
  CONTACT_STATUSES,
  STATUS_LABELS,
  type EnquiryStatus,
} from '@/lib/site-content';
import { useToast } from '@/components/admin/toast-provider';
import { useConfirm } from '@/components/admin/confirm-dialog';

type Enquiry = {
  id: string;
  kind: 'admission' | 'contact';
  name: string;
  email: string;
  phone: string;
  grade: string | null;
  message: string;
  status: EnquiryStatus;
  is_read: boolean;
  internal_notes: string;
  created_at: string;
  updated_at: string;
};

type ListResponse = {
  data: Enquiry[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  error?: string;
};

const PAGE_SIZE = 10;

function formatDate(value: string) {
  return new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function timeAgo(value: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function EnquiriesWorkspace({ kind, selectedId }: { kind: 'admission' | 'contact' | undefined; selectedId: string | null }) {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const confirm = useConfirm();

  const [rows, setRows] = useState<Enquiry[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [fetchedSelected, setFetchedSelected] = useState<{ id: string; data: Enquiry } | null>(null);
  const [selectedLoading, setSelectedLoading] = useState(false);
  const [notesDraft, setNotesDraft] = useState<{ id: string; value: string } | null>(null);
  const [savingNotes, setSavingNotes] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const selectedRow = selectedId ? rows.find((row) => row.id === selectedId) ?? null : null;
  const active = selectedId ? selectedRow ?? (fetchedSelected?.id === selectedId ? fetchedSelected.data : null) : rows[0] ?? null;
  const notes = active && notesDraft?.id === active.id ? notesDraft.value : active?.internal_notes ?? '';

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (kind) params.set('kind', kind);
    if (status) params.set('status', status);
    if (searchTerm) params.set('search', searchTerm);
    if (unreadOnly) params.set('unread', '1');
    return params.toString();
  }, [kind, searchTerm, status, unreadOnly]);

  const loadList = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const params = new URLSearchParams(queryString);
      params.set('page', String(page));
      params.set('pageSize', String(PAGE_SIZE));
      const response = await fetch(`/api/admin/enquiries?${params.toString()}`, { cache: 'no-store' });
      const result = await response.json() as ListResponse;
      if (!response.ok) {
        setLoadError(result.error || 'Enquiries could not be loaded.');
        return;
      }
      setRows(result.data);
      setTotal(result.total);
      setTotalPages(result.totalPages || 1);
      if (result.totalPages > 0 && page > result.totalPages) setPage(result.totalPages);
    } catch {
      setLoadError('Enquiries could not be loaded. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [page, queryString]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadList(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadList, reloadKey]);

  useEffect(() => {
    if (!selectedId || selectedRow) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setSelectedLoading(true);
      fetch(`/api/admin/enquiries/${selectedId}`, { cache: 'no-store' })
        .then(async (response) => {
          const result = await response.json() as { data?: Enquiry; error?: string };
          if (cancelled) return;
          if (!response.ok || !result.data) {
            setFetchedSelected(null);
            if (response.status !== 404) toastError(result.error || 'Enquiry could not be loaded.');
          } else {
            setFetchedSelected({ id: selectedId, data: result.data });
          }
        })
        .catch(() => { if (!cancelled) setFetchedSelected(null); })
        .finally(() => { if (!cancelled) setSelectedLoading(false); });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [selectedId, selectedRow, toastError]);

  function updateUrl(next: { kind?: string; id?: string | null }) {
    const params = new URLSearchParams();
    const nextKind = next.kind === undefined ? kind : next.kind || undefined;
    if (nextKind) params.set('kind', nextKind);
    if (next.id) params.set('id', next.id);
    const query = params.toString();
    router.replace(`/admin/enquiries${query ? `?${query}` : ''}`, { scroll: false });
  }

  function replaceRow(updated: Enquiry) {
    setRows((current) => current.map((row) => (row.id === updated.id ? updated : row)));
    setFetchedSelected((current) => (current?.id === updated.id ? { ...current, data: updated } : current));
  }

  async function patchEnquiry(id: string, body: Record<string, unknown>, successMessage: string) {
    setUpdatingId(id);
    try {
      const response = await fetch('/api/admin/enquiries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...body }),
      });
      const result = await response.json() as { data?: Enquiry; error?: string };
      if (!response.ok || !result.data) {
        toastError(result.error || 'Enquiry could not be updated.');
        return null;
      }
      replaceRow(result.data);
      success(successMessage);
      router.refresh();
      return result.data;
    } catch {
      toastError('Enquiry could not be updated.');
      return null;
    } finally {
      setUpdatingId(null);
    }
  }

  async function saveNotes() {
    if (!active) return;
    setSavingNotes(true);
    const saved = await patchEnquiry(active.id, { internal_notes: notes }, 'Internal notes saved.');
    if (saved) setNotesDraft(null);
    setSavingNotes(false);
  }

  async function deleteEnquiry(enquiry: Enquiry) {
    const confirmed = await confirm({
      title: 'Delete this enquiry?',
      message: `The enquiry from ${enquiry.name} and its linked notification will be permanently deleted. This cannot be undone.`,
      confirmLabel: 'Delete enquiry',
      tone: 'danger',
    });
    if (!confirmed) return;
    setUpdatingId(enquiry.id);
    try {
      const response = await fetch('/api/admin/enquiries', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: enquiry.id }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        toastError(result.error || 'Enquiry could not be deleted.');
        return;
      }
      success('Enquiry deleted.');
      setRows((current) => current.filter((row) => row.id !== enquiry.id));
      if (fetchedSelected?.id === enquiry.id) setFetchedSelected(null);
      if (notesDraft?.id === enquiry.id) setNotesDraft(null);
      if (selectedId === enquiry.id) updateUrl({ id: null });
      setReloadKey((key) => key + 1);
      router.refresh();
    } catch {
      toastError('Enquiry could not be deleted.');
    } finally {
      setUpdatingId(null);
    }
  }

  const statusOptions = kind === 'admission' ? ADMISSION_STATUSES : kind === 'contact' ? CONTACT_STATUSES : ALL_STATUSES;
  const exportUrl = `/api/admin/enquiries/export${queryString ? `?${queryString}` : ''}`;
  const activeStatusOptions = active ? (active.kind === 'admission' ? ADMISSION_STATUSES : CONTACT_STATUSES) : statusOptions;
  const rangeStart = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(total, page * PAGE_SIZE);

  return (
    <div className="admin-page admin-enquiries-page">
      <div className="admin-page-intro">
        <div>
          <p className="admin-eyebrow">Enquiry inbox</p>
          <h2>{kind === 'admission' ? 'Admission enquiries' : kind === 'contact' ? 'Contact enquiries' : 'All enquiries'}</h2>
          <p>Read every message from families, update its status, keep private notes and export records.</p>
        </div>
        <div className="admin-intro-actions">
          <button type="button" className="admin-btn admin-btn-outline" onClick={() => setReloadKey((key) => key + 1)} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'admin-spin' : ''} />Refresh
          </button>
          <a className="admin-btn admin-btn-primary" href={exportUrl}>
            <Download size={15} />Export CSV
          </a>
        </div>
      </div>

      <div className="admin-tabs-row">
        <div className="admin-tabs" role="tablist" aria-label="Enquiry type">
          <button type="button" role="tab" aria-selected={!kind} className={!kind ? 'is-active' : ''} onClick={() => updateUrl({ kind: '', id: null })}>
            <Inbox size={15} />All enquiries
          </button>
          <button type="button" role="tab" aria-selected={kind === 'admission'} className={kind === 'admission' ? 'is-active' : ''} onClick={() => updateUrl({ kind: 'admission', id: null })}>
            <GraduationCap size={15} />Admission
          </button>
          <button type="button" role="tab" aria-selected={kind === 'contact'} className={kind === 'contact' ? 'is-active' : ''} onClick={() => updateUrl({ kind: 'contact', id: null })}>
            <MessageSquareText size={15} />Contact
          </button>
        </div>
        <label className="admin-toggle-check">
          <input type="checkbox" checked={unreadOnly} onChange={(event) => { setUnreadOnly(event.target.checked); setPage(1); }} />
          <span>Unread only</span>
        </label>
      </div>

      <div className="admin-filter-bar">
        <label className="admin-search-field">
          <Search size={16} />
          <input type="search" placeholder="Search name, email, phone, grade or message…" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} aria-label="Search enquiries" />
        </label>
        <label className="admin-select-field">
          <span>Status</span>
          <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            {statusOptions.map((option) => <option key={option} value={option}>{STATUS_LABELS[option]}</option>)}
          </select>
        </label>
      </div>

      <div className="admin-enquiry-layout">
        <section className="admin-card admin-enquiry-list-card">
          {loading && rows.length === 0 ? (
            <div className="admin-loading-inline"><Loader2 size={20} className="admin-spin" /><span>Loading enquiries…</span></div>
          ) : loadError ? (
            <div className="admin-empty">
              <AlertCircle size={24} />
              <p>{loadError}</p>
              <button type="button" className="admin-btn admin-btn-outline" onClick={() => setReloadKey((key) => key + 1)}>Try again</button>
            </div>
          ) : rows.length === 0 ? (
            <div className="admin-empty">
              <Inbox size={26} />
              <p>No enquiries match these filters.</p>
              {(searchTerm || status || unreadOnly) && (
                <button type="button" className="admin-btn admin-btn-outline" onClick={() => { setSearchInput(''); setSearchTerm(''); setStatus(''); setUnreadOnly(false); setPage(1); }}>Clear filters</button>
              )}
            </div>
          ) : (
            <>
              <ul className="admin-enquiry-rows">
                {rows.map((row) => (
                  <li key={row.id}>
                    <button
                      type="button"
                      className={`admin-enquiry-row${active?.id === row.id ? ' is-selected' : ''}${row.is_read ? '' : ' is-unread'}`}
                      onClick={() => updateUrl({ id: row.id })}
                    >
                      <span className={`admin-enquiry-avatar is-${row.kind}`}>{row.name.slice(0, 1).toUpperCase()}</span>
                      <span className="admin-enquiry-row-copy">
                        <span className="admin-enquiry-row-top">
                          <strong>{row.name}</strong>
                          <small>{timeAgo(row.created_at)}</small>
                        </span>
                        <span className="admin-enquiry-row-subject">{row.kind === 'admission' ? 'Admission enquiry' : 'Contact message'}{row.grade ? ` · ${row.grade}` : ''}</span>
                        <span className="admin-enquiry-row-preview">{row.message}</span>
                        <span className="admin-enquiry-row-meta">
                          <span className={`admin-status status-${row.status}`}>{STATUS_LABELS[row.status] ?? row.status}</span>
                          {!row.is_read && <span className="admin-unread-dot"><Circle size={8} fill="currentColor" />Unread</span>}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="admin-pagination">
                <span>Showing {rangeStart}–{rangeEnd} of {total}</span>
                <div>
                  <button type="button" className="admin-icon-btn" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1 || loading} aria-label="Previous page"><ChevronLeft size={17} /></button>
                  <span className="admin-page-indicator">{page} / {totalPages}</span>
                  <button type="button" className="admin-icon-btn" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages || loading} aria-label="Next page"><ChevronRight size={17} /></button>
                </div>
              </div>
            </>
          )}
        </section>

        <aside className="admin-card admin-enquiry-detail">
          {selectedLoading && !active ? (
            <div className="admin-loading-inline"><Loader2 size={20} className="admin-spin" /><span>Loading enquiry…</span></div>
          ) : !active ? (
            <div className="admin-empty">
              <Mail size={26} />
              <p>Select an enquiry from the list to read it and manage its status.</p>
            </div>
          ) : (
            <>
              <div className="admin-detail-head">
                <div>
                  <span className={`admin-kind-pill is-${active.kind}`}>{active.kind === 'admission' ? 'Admission enquiry' : 'Contact message'}</span>
                  <h2>{active.name}</h2>
                  <small>Received {formatDate(active.created_at)}</small>
                </div>
                <button
                  type="button"
                  className="admin-icon-btn admin-danger-icon"
                  onClick={() => void deleteEnquiry(active)}
                  disabled={updatingId === active.id}
                  aria-label="Delete enquiry"
                >
                  <Trash2 size={17} />
                </button>
              </div>

              <div className="admin-detail-contact">
                <a href={`mailto:${active.email}`}><Mail size={15} /><span>{active.email}</span></a>
                <a href={`tel:${active.phone}`}><Phone size={15} /><span>{active.phone}</span></a>
                {active.grade && <span><GraduationCap size={15} /><span>{active.grade}</span></span>}
              </div>

              <div className="admin-detail-status-row">
                <label className="admin-field">
                  <span className="admin-field-label">Status</span>
                  <select
                    value={active.status}
                    disabled={updatingId === active.id}
                    onChange={(event) => void patchEnquiry(active.id, { status: event.target.value }, 'Enquiry status updated.')}
                  >
                    {activeStatusOptions.map((option) => <option key={option} value={option}>{STATUS_LABELS[option]}</option>)}
                  </select>
                </label>
                <button
                  type="button"
                  className="admin-btn admin-btn-outline admin-btn-sm"
                  disabled={updatingId === active.id}
                  onClick={() => void patchEnquiry(active.id, { is_read: !active.is_read }, active.is_read ? 'Marked as unread.' : 'Marked as read.')}
                >
                  {active.is_read ? <><Circle size={14} />Mark unread</> : <><MailOpen size={14} />Mark read</>}
                </button>
              </div>

              <div className="admin-detail-message">
                <p className="admin-eyebrow">Message</p>
                <p>{active.message}</p>
              </div>

              <div className="admin-detail-notes">
                <label className="admin-field">
                  <span className="admin-field-label"><StickyNote size={14} />Internal notes <small>Private to the admin team</small></span>
                  <textarea rows={4} value={notes} onChange={(event) => setNotesDraft({ id: active.id, value: event.target.value })} placeholder="Add follow-up notes, call outcomes or next steps…" />
                </label>
                <div className="admin-detail-notes-actions">
                  <button type="button" className="admin-btn admin-btn-primary admin-btn-sm" onClick={() => void saveNotes()} disabled={savingNotes || updatingId === active.id || notes === (active.internal_notes ?? '')}>
                    {savingNotes ? <Loader2 size={14} className="admin-spin" /> : <Save size={14} />}
                    Save notes
                  </button>
                  <a className="admin-btn admin-btn-outline admin-btn-sm" href={`mailto:${active.email}?subject=${encodeURIComponent('Re: Your enquiry to Jamia Suffa International Academy')}`}>
                    <Mail size={14} />Reply by email
                  </a>
                  <button
                    type="button"
                    className="admin-btn admin-btn-ghost admin-btn-sm"
                    disabled={updatingId === active.id || active.status !== 'new'}
                    onClick={() => void patchEnquiry(active.id, { status: 'contacted', is_read: true }, 'Enquiry marked as contacted.')}
                  >
                    <Check size={14} />Mark contacted
                  </button>
                </div>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

export default function EnquiriesManager() {
  const searchParams = useSearchParams();
  const kindParam = searchParams.get('kind');
  const kind = kindParam === 'admission' || kindParam === 'contact' ? kindParam : undefined;
  const selectedId = searchParams.get('id');
  return <EnquiriesWorkspace key={kind ?? 'all'} kind={kind} selectedId={selectedId} />;
}
