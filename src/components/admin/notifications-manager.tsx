'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Bell,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Circle,
  GraduationCap,
  Loader2,
  MailOpen,
  MessageSquareText,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { useToast } from '@/components/admin/toast-provider';
import { useConfirm } from '@/components/admin/confirm-dialog';

type NotificationRow = {
  id: string;
  enquiry_id: string | null;
  kind: 'admission' | 'contact' | 'donation' | 'fee_payment';
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
};

const PAGE_SIZE = 12;

function formatDate(value: string) {
  return new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function timeAgo(value: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export default function NotificationsManager() {
  const router = useRouter();
  const { success, error: toastError, info } = useToast();
  const confirm = useConfirm();
  const [rows, setRows] = useState<NotificationRow[]>([]);
  const [total, setTotal] = useState(0);
  const [unread, setUnread] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [kindFilter, setKindFilter] = useState<'all' | 'admission' | 'contact' | 'donation' | 'fee_payment'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE), state: readFilter, kind: kindFilter });
      if (search.trim()) params.set('search', search.trim());
      const response = await fetch(`/api/admin/notifications?${params}`, { cache: 'no-store' });
      const result = await response.json() as { data?: NotificationRow[]; total?: number; unreadCount?: number; totalPages?: number; error?: string };
      if (!response.ok || !result.data) {
        setLoadError(result.error || 'Notifications could not be loaded.');
        return;
      }
      setRows(result.data);
      setTotal(result.total ?? 0);
      setUnread(result.unreadCount ?? 0);
      setTotalPages(result.totalPages ?? 1);
      if ((result.totalPages ?? 1) > 0 && page > (result.totalPages ?? 1)) setPage(result.totalPages ?? 1);
    } catch {
      setLoadError('Notifications could not be loaded. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [page, readFilter, kindFilter, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load, reloadKey]);

  useEffect(() => {
    let supabase;
    try {
      supabase = getSupabaseBrowserClient();
    } catch {
      return;
    }
    const channel = supabase
      .channel('admin-notifications-page')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'admin_notifications' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          const row = payload.new as NotificationRow;
          info(`${row.title}: ${row.message}`);
        }
        if (page === 1) void load();
        else setReloadKey((key) => key + 1);
        router.refresh();
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [info, load, page, router]);

  async function markAllRead() {
    setBusyId('all');
    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mark_all_read: true }),
      });
      if (!response.ok) {
        toastError('Notifications could not be updated.');
        return;
      }
      success('All notifications marked as read.');
      setUnread(0);
      setRows((current) => readFilter === 'unread' ? [] : current.map((row) => ({ ...row, is_read: true })));
      setReloadKey((key) => key + 1);
      router.refresh();
    } catch {
      toastError('Notifications could not be updated.');
    } finally {
      setBusyId(null);
    }
  }

  async function toggleRead(row: NotificationRow) {
    setBusyId(row.id);
    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: row.id, is_read: !row.is_read }),
      });
      if (!response.ok) {
        toastError('Notification could not be updated.');
        return;
      }
      setRows((current) => current.map((entry) => (entry.id === row.id ? { ...entry, is_read: !row.is_read } : entry)));
      success(row.is_read ? 'Notification marked unread.' : 'Notification marked read.');
      setUnread((count) => Math.max(0, row.is_read ? count + 1 : count - 1));
      setReloadKey((key) => key + 1);
      router.refresh();
    } catch {
      toastError('Notification could not be updated.');
    } finally {
      setBusyId(null);
    }
  }

  async function remove(row: NotificationRow) {
    const confirmed = await confirm({
      title: 'Delete notification?',
      message: `Delete the alert “${row.title}” for ${row.message}? The enquiry itself is not deleted.`,
      confirmLabel: 'Delete notification',
      tone: 'danger',
    });
    if (!confirmed) return;
    setBusyId(row.id);
    try {
      const response = await fetch(`/api/admin/notifications?id=${encodeURIComponent(row.id)}`, { method: 'DELETE' });
      if (!response.ok) {
        const result = await response.json() as { error?: string };
        toastError(result.error || 'Notification could not be deleted.');
        return;
      }
      success('Notification deleted.');
      setRows((current) => current.filter((entry) => entry.id !== row.id));
      setTotal((count) => Math.max(0, count - 1));
      if (!row.is_read) setUnread((count) => Math.max(0, count - 1));
      setReloadKey((key) => key + 1);
      router.refresh();
    } catch {
      toastError('Notification could not be deleted.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-intro">
        <div>
          <p className="admin-eyebrow">Realtime alerts</p>
          <h2>Notifications</h2>
          <p>Every new admission or contact enquiry creates an alert here and in the top bar automatically.</p>
        </div>
        <div className="admin-intro-actions">
          <button type="button" className="admin-btn admin-btn-outline" onClick={() => setReloadKey((key) => key + 1)} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'admin-spin' : ''} />Refresh
          </button>
          <button type="button" className="admin-btn admin-btn-primary" onClick={() => void markAllRead()} disabled={unread === 0 || busyId === 'all'}>
            {busyId === 'all' ? <Loader2 size={15} className="admin-spin" /> : <CheckCheck size={16} />}Mark all read
          </button>
        </div>
      </div>

      <div className="admin-mini-stats">
        <div><span><Bell size={17} /></span><strong>{total}</strong><small>Matching notifications</small></div>
        <div><span className="is-gold"><Circle size={14} fill="currentColor" /></span><strong>{unread}</strong><small>Unread alerts</small></div>
      </div>

      <div className="admin-tabs-row">
        <div className="admin-tabs" role="group" aria-label="Filter notifications by read status">
          {(['all', 'unread', 'read'] as const).map((value) => (
            <button key={value} type="button" className={readFilter === value ? 'is-active' : ''} aria-pressed={readFilter === value} onClick={() => { setReadFilter(value); setPage(1); }}>
              {value === 'all' ? 'All' : value === 'unread' ? 'Unread' : 'Read'}
            </button>
          ))}
        </div>
        <label className="admin-select-field">Enquiry type
          <select value={kindFilter} onChange={(event) => { setKindFilter(event.target.value as typeof kindFilter); setPage(1); }}>
            <option value="all">All types</option><option value="admission">Admission</option><option value="contact">Contact</option><option value="donation">Donation</option><option value="fee_payment">Fee payment</option>
          </select>
        </label>
      </div>
      <label className="admin-search-field">
        <Search size={16} />
        <input type="search" aria-label="Search notifications" placeholder="Search notifications" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
      </label>

      <section className="admin-card">
        {loading && rows.length === 0 ? (
          <div className="admin-loading-inline"><Loader2 size={20} className="admin-spin" /><span>Loading notifications…</span></div>
        ) : loadError ? (
          <div className="admin-empty">
            <AlertCircle size={24} />
            <p>{loadError}</p>
            <button type="button" className="admin-btn admin-btn-outline" onClick={() => setReloadKey((key) => key + 1)}>Try again</button>
          </div>
        ) : rows.length === 0 ? (
          <div className="admin-empty">
            <Bell size={26} />
            <p>No notifications match these filters.</p>
          </div>
        ) : (
          <>
            <ul className="admin-notification-list">
              {rows.map((row) => (
                <li key={row.id} className={row.is_read ? '' : 'is-unread'}>
                  <span className={`admin-alert-icon is-${row.kind}`}>{row.kind === 'admission' ? <GraduationCap size={17} /> : row.kind === 'donation' || row.kind === 'fee_payment' ? <Circle size={17} /> : <MessageSquareText size={17} />}</span>
                  <div className="admin-notification-copy">
                    <div>
                      <strong>{row.title}</strong>
                      {!row.is_read && <span className="admin-unread-dot"><Circle size={8} fill="currentColor" />New</span>}
                    </div>
                    <p>{row.message}</p>
                    <small title={formatDate(row.created_at)}>{timeAgo(row.created_at)} · {formatDate(row.created_at)}</small>
                  </div>
                  <div className="admin-notification-actions">
                    {row.enquiry_id && (
                      <Link className="admin-btn admin-btn-outline admin-btn-sm" href={`/admin/enquiries?kind=${row.kind}&id=${row.enquiry_id}`}>View enquiry</Link>
                    )}
                    <button type="button" className="admin-icon-btn" onClick={() => void toggleRead(row)} disabled={busyId === row.id} aria-label={row.is_read ? 'Mark unread' : 'Mark read'} title={row.is_read ? 'Mark unread' : 'Mark read'}>
                      <MailOpen size={16} />
                    </button>
                    <button type="button" className="admin-icon-btn admin-danger-icon" onClick={() => void remove(row)} disabled={busyId === row.id} aria-label="Delete notification" title="Delete notification">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="admin-pagination">
              <span>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(total, page * PAGE_SIZE)} of {total}</span>
              <div>
                <button type="button" className="admin-icon-btn" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1 || loading} aria-label="Previous page"><ChevronLeft size={17} /></button>
                <span className="admin-page-indicator">{page} / {totalPages}</span>
                <button type="button" className="admin-icon-btn" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages || loading} aria-label="Next page"><ChevronRight size={17} /></button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
