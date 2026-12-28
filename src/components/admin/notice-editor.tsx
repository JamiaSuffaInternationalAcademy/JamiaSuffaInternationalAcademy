'use client';

import { useState } from 'react';
import { ArrowLeft, Eye, Save } from 'lucide-react';
import { useConfirm } from '@/components/admin/confirm-dialog';
import ImageUploadField from '@/components/admin/image-upload-field';
import NoticeDialog from '@/components/notices/notice-dialog';
import { displayOptions, frequencyOptions, isSafeLink, pageOptions, sizeOptions, type Notice } from '@/lib/notices';

export type NoticeDraft = Omit<Notice, 'id' | 'created_at' | 'updated_at'> & { id?: string };

/** datetime-local fields use the administrator's own time zone. */
function toLocalInput(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function fromLocalInput(value: string) {
  const time = value ? new Date(value).getTime() : NaN;
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

function problem(draft: NoticeDraft) {
  if (!draft.title.trim()) return 'Enter a title for this notice.';
  if (draft.image_url && !isSafeLink(draft.image_url)) return 'The image address must start with https:// or /.';
  if (draft.link_url && !isSafeLink(draft.link_url)) return 'The button link must start with https:// or /, such as /admissions.';
  if (draft.link_label && !draft.link_url) return 'Add a link for the button, or clear the button text.';
  if (draft.starts_at && draft.ends_at && draft.ends_at <= draft.starts_at) return 'The end time must be after the start time.';
  return '';
}

function Options<Value extends string>({ label, value, options, onChange }: { label: string; value: Value; options: Record<Value, string>; onChange: (value: Value) => void }) {
  return <label className="admin-field"><span className="admin-field-label">{label}</span><select value={value} onChange={(event) => onChange(event.target.value as Value)}>{(Object.entries(options) as [Value, string][]).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>;
}

export default function NoticeEditor({ initial, saving, onCancel, onSave }: { initial: NoticeDraft; saving: boolean; onCancel: () => void; onSave: (draft: NoticeDraft) => void }) {
  const confirm = useConfirm();
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(false);
  const change = (values: Partial<NoticeDraft>) => { setDraft((current) => ({ ...current, ...values })); setError(''); };
  const seconds = (value: string, max: number) => Math.min(max, Number(value.replace(/\D/g, '')) || 0);

  function check(next: () => void) {
    const issue = problem(draft);
    setError(issue);
    if (!issue) next();
  }

  async function leave() {
    if (JSON.stringify(draft) !== JSON.stringify(initial) && !await confirm({ title: 'Leave without saving?', message: 'Your changes to this notice will be lost.', confirmLabel: 'Leave', cancelLabel: 'Keep editing', tone: 'danger' })) return;
    onCancel();
  }

  return <>
    <div className="admin-page-intro"><div><h2>{initial.id ? 'Edit notice' : 'Add notice'}</h2></div><button type="button" className="admin-btn admin-btn-outline" onClick={() => void leave()} disabled={saving}><ArrowLeft size={16}/>All notices</button></div>
    <form className="admin-card notice-editor" noValidate onSubmit={(event) => { event.preventDefault(); check(() => onSave(draft)); }}>
      <section>
        <h3>What to show</h3>
        <ImageUploadField label="Image" value={draft.image_url ?? ''} onChange={(value) => setDraft((current) => ({ ...current, image_url: value || null, image_file_id: current.image_url === value ? current.image_file_id : null }))} onUploaded={(asset) => setDraft((current) => ({ ...current, image_url: asset.url, image_file_id: asset.fileId }))} accept="image/jpeg,image/png,image/webp" helper="Optional. JPG, PNG or WebP. A banner about 1200 pixels wide looks sharp on every screen."/>
        <label className="admin-field"><span className="admin-field-label">Title</span><input maxLength={120} value={draft.title} onChange={(event) => change({ title: event.target.value })} placeholder="e.g. Results will be out on 29 January 2027"/></label>
        <label className="admin-field"><span className="admin-field-label">Message <small>(optional)</small></span><textarea rows={4} maxLength={1000} value={draft.message} onChange={(event) => change({ message: event.target.value })}/></label>
        {draft.image_url && <label className="admin-check"><input type="checkbox" checked={draft.show_text} onChange={(event) => change({ show_text: event.target.checked })}/><span>Show the title and message under the image. Turn this off if the image already says it all.</span></label>}
        <div className="notice-fields"><label className="admin-field"><span className="admin-field-label">Button text <small>(optional)</small></span><input maxLength={40} value={draft.link_label ?? ''} onChange={(event) => change({ link_label: event.target.value || null })} placeholder="e.g. Apply now"/></label><label className="admin-field"><span className="admin-field-label">Button link <small>(optional)</small></span><input maxLength={1000} value={draft.link_url ?? ''} onChange={(event) => change({ link_url: event.target.value.trim() || null })} placeholder="/admissions or https://…"/></label></div>
      </section>
      <section>
        <h3>When to show it</h3>
        <label className="admin-check"><input type="checkbox" checked={draft.is_active} onChange={(event) => change({ is_active: event.target.checked })}/><span>Show this notice on the website</span></label>
        <div className="notice-fields"><label className="admin-field"><span className="admin-field-label">Start <small>(empty means now)</small></span><input type="datetime-local" value={toLocalInput(draft.starts_at)} onChange={(event) => change({ starts_at: fromLocalInput(event.target.value) })}/></label><label className="admin-field"><span className="admin-field-label">End <small>(empty means until you switch it off)</small></span><input type="datetime-local" value={toLocalInput(draft.ends_at)} onChange={(event) => change({ ends_at: fromLocalInput(event.target.value) })}/></label></div>
      </section>
      <section>
        <h3>Where and how often</h3>
        <div className="notice-fields">
          <Options label="Pages" value={draft.pages} options={pageOptions} onChange={(pages) => change({ pages })}/>
          <Options label="How often each visitor sees it" value={draft.frequency} options={frequencyOptions} onChange={(frequency) => change({ frequency })}/>
          <Options label="Style" value={draft.display} options={displayOptions} onChange={(display) => change({ display })}/>
          {draft.display === 'center' && <Options label="Size" value={draft.size} options={sizeOptions} onChange={(size) => change({ size })}/>}
          <label className="admin-field"><span className="admin-field-label">Open after (seconds)</span><input inputMode="numeric" value={draft.delay_seconds} onChange={(event) => change({ delay_seconds: seconds(event.target.value, 60) })}/></label>
          <label className="admin-field"><span className="admin-field-label">Close by itself after (seconds)</span><input inputMode="numeric" value={draft.auto_close_seconds} onChange={(event) => change({ auto_close_seconds: seconds(event.target.value, 120) })}/><small className="admin-field-hint">0 keeps it open until the visitor closes it.</small></label>
        </div>
      </section>
      {error && <p className="admin-form-error" role="alert">{error}</p>}
      <div className="notice-editor-actions"><button type="button" className="admin-btn admin-btn-outline" onClick={() => check(() => setPreview(true))}><Eye size={16}/>Preview</button><button type="submit" className="admin-btn admin-btn-primary" disabled={saving}><Save size={16}/>{saving ? 'Saving…' : 'Save notice'}</button></div>
    </form>
    {preview && <NoticeDialog notice={{ ...draft, id: draft.id ?? 'preview', updated_at: '' }} onClose={() => setPreview(false)}/>}
  </>;
}
