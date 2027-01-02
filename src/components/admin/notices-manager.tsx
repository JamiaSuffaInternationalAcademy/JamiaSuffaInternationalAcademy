'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CircleStop, ExternalLink, Eye, ImageIcon, Loader2, Megaphone, Pencil, Plus, Trash2 } from 'lucide-react';
import { useConfirm } from '@/components/admin/confirm-dialog';
import NoticeEditor, { type NoticeDraft } from '@/components/admin/notice-editor';
import { useToast } from '@/components/admin/toast-provider';
import NoticeDialog from '@/components/notices/notice-dialog';
import NoticeLetter from '@/components/notices/notice-letter';
import { displayOptions, frequencyOptions, noticeStatus, pageOptions, type Notice } from '@/lib/notices';

const blankNotice: NoticeDraft = { title: '', message: '', image_url: null, image_file_id: null, show_text: true, link_url: null, link_label: null, pages: 'home', frequency: 'session', display: 'center', size: 'medium', delay_seconds: 1, auto_close_seconds: 0, design: null, is_active: true, is_published: true, starts_at: null, ends_at: null };

const when = (value: string) => new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

function schedule(notice: Notice) {
  if (notice.starts_at && notice.ends_at) return `${when(notice.starts_at)} to ${when(notice.ends_at)}`;
  if (notice.starts_at) return `From ${when(notice.starts_at)}`;
  if (notice.ends_at) return `Until ${when(notice.ends_at)}`;
  return 'No end date for the popup';
}

async function send(method: 'POST' | 'PATCH' | 'DELETE', body?: object, query = '') {
  const response = await fetch(`/api/admin/notices${query}`, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  const result = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new Error(result.error || 'The notice could not be saved.');
}

export default function NoticesManager() {
  const { toast } = useToast();
  const confirm = useConfirm();
  const [notices, setNotices] = useState<Notice[] | null>(null);
  const [now, setNow] = useState(0);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<NoticeDraft | null>(null);
  const [preview, setPreview] = useState<Notice | null>(null);
  const [busy, setBusy] = useState('');

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch('/api/admin/notices', { cache: 'no-store', signal });
      const result = await response.json() as { notices?: Notice[] };
      if (!response.ok) throw new Error();
      setNotices(result.notices ?? []);
      setNow(Date.now());
      setFailed(false);
    } catch {
      if (!signal?.aborted) setFailed(true);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void load(controller.signal), 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [load]);

  async function run(id: string, action: () => Promise<void>, done: string) {
    setBusy(id);
    try {
      await action();
      toast(done, 'success');
      await load();
      return true;
    } catch (reason) {
      toast(reason instanceof Error ? reason.message : 'The notice could not be saved.', 'error');
      return false;
    } finally {
      setBusy('');
    }
  }

  async function save(draft: NoticeDraft) {
    if (await run('editor', () => send(draft.id ? 'PATCH' : 'POST', draft), draft.id ? 'Notice saved.' : 'Notice added.')) setEditing(null);
  }

  async function remove(notice: Notice) {
    if (!await confirm({ title: 'Delete this notice?', message: `“${notice.title}” will be removed for good, including from the Notices page.`, confirmLabel: 'Delete notice', tone: 'danger' })) return;
    await run(notice.id, () => send('DELETE', undefined, `?id=${notice.id}`), 'Notice deleted.');
  }

  async function makePopup(notice: Notice) {
    const others = live.filter((item) => item.id !== notice.id);
    const expired = noticeStatus({ ...notice, is_active: true }, now).tone !== 'verified';
    const message = [`“${notice.title}” will open for visitors now.`, others.length ? `${others.map((item) => `“${item.title}”`).join(', ')} will stop opening, but stays in this list.` : '', expired ? 'Its old popup date will be cleared.' : ''].filter(Boolean).join(' ');
    if (!await confirm({ title: 'Make this the popup?', message, confirmLabel: 'Make popup' })) return;
    await run(notice.id, () => send('PATCH', { action: 'popup', id: notice.id }), 'This notice is now the popup.');
  }

  const live = (notices ?? []).filter((notice) => noticeStatus(notice, now).tone === 'verified');

  if (editing) return <div className="admin-page notices-admin-page"><NoticeEditor initial={editing} saving={busy === 'editor'} onCancel={() => setEditing(null)} onSave={(draft) => void save(draft)}/></div>;

  return <div className="admin-page notices-admin-page">
    <div className="admin-page-intro"><div><h2>Notices</h2><p>All your notices, old and new. Choose which one opens as the popup and which ones are listed on the <Link href="/notices" target="_blank">Notices page <ExternalLink size={14} aria-hidden="true"/></Link></p></div><button type="button" className="admin-btn admin-btn-primary" onClick={() => setEditing(blankNotice)}><Plus size={16}/>Add notice</button></div>
    {live.length > 1 && <p className="notice-hint" role="status">{live.length} popups are live. A visitor sees one at a time, starting with the newest.</p>}
    {failed ? <section className="admin-card admin-empty" role="alert"><p>Notices could not be loaded.</p><button type="button" className="admin-btn admin-btn-outline" onClick={() => void load()}>Try again</button></section>
      : !notices ? <section className="admin-card admin-loading-inline" role="status"><Loader2 size={20} className="admin-spin"/>Loading notices…</section>
      : !notices.length ? <section className="admin-card admin-empty"><Megaphone size={28} aria-hidden="true"/><p>No notices yet. Add one with a picture or a short message.</p><button type="button" className="admin-btn admin-btn-outline" onClick={() => setEditing(blankNotice)}><Plus size={16}/>Add notice</button></section>
      : <ul className="notice-list">{notices.map((notice) => {
        const status = noticeStatus(notice, now);
        return <li className="admin-card" key={notice.id}>
          <div className="notice-thumb">{notice.design ? <div className="notice-thumb-sheet" aria-hidden="true"><NoticeLetter title={notice.title} message={notice.message} logo={notice.image_url} design={notice.design}/></div> : notice.image_url ? <img src={notice.image_url} alt="" loading="lazy"/> : <ImageIcon size={24} aria-hidden="true"/>}</div>
          <div className="notice-info">
            <div><h3>{notice.title}</h3><span className={`admin-status fee-state is-${status.tone}`}>{status.label}</span></div>
            <p>{schedule(notice)}</p>
            <p>{pageOptions[notice.pages]} · {frequencyOptions[notice.frequency]} · {displayOptions[notice.display]}</p>
          </div>
          <div className="notice-actions">
            <label className="notice-switch"><input type="checkbox" role="switch" checked={notice.is_published} disabled={busy === notice.id} onChange={(event) => { const is_published = event.target.checked; void run(notice.id, () => send('PATCH', { action: 'publish', id: notice.id, is_published }), is_published ? 'Added to the Notices page.' : 'Removed from the Notices page.'); }}/><span>Notices page</span><span className="admin-visually-hidden">: {notice.title}</span></label>
            {status.tone === 'verified' || status.tone === 'review'
              ? <button type="button" className="admin-btn admin-btn-outline" disabled={busy === notice.id} onClick={() => void run(notice.id, () => send('PATCH', { action: 'stop', id: notice.id }), 'Popup stopped.')}><CircleStop size={16}/>Stop popup</button>
              : <button type="button" className="admin-btn admin-btn-primary" disabled={busy === notice.id} onClick={() => void makePopup(notice)}><Megaphone size={16}/>Make popup</button>}
            <button type="button" className="admin-btn admin-btn-outline" onClick={() => setPreview(notice)}><Eye size={16}/>Preview</button>
            <button type="button" className="admin-btn admin-btn-outline" onClick={() => setEditing(notice)}><Pencil size={16}/>Edit</button>
            <button type="button" className="admin-icon-btn" disabled={busy === notice.id} onClick={() => void remove(notice)} aria-label={`Delete ${notice.title}`}><Trash2 size={17}/></button>
          </div>
        </li>;
      })}</ul>}
    {preview && <NoticeDialog key={preview.id} notice={preview} onClose={() => setPreview(null)}/>}
  </div>;
}
