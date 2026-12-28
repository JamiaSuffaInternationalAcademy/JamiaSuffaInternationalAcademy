'use client';

import { useState } from 'react';
import { ArrowLeft, Eye, ImageIcon, Save, ScrollText } from 'lucide-react';
import { useConfirm } from '@/components/admin/confirm-dialog';
import ImageUploadField from '@/components/admin/image-upload-field';
import { NoticeColorFields, NoticeLineFields, NoticeSignFields } from '@/components/admin/notice-design-fields';
import NoticeDialog from '@/components/notices/notice-dialog';
import NoticeLetter from '@/components/notices/notice-letter';
import { letterLogo, starterDesign, starterMessage, type NoticeDesign } from '@/lib/notice-design';
import { displayOptions, frequencyOptions, isSafeLink, pageOptions, sizeOptions, type Notice } from '@/lib/notices';

export type NoticeDraft = Omit<Notice, 'id' | 'created_at' | 'updated_at'> & { id?: string };

const imageTypes = 'image/jpeg,image/png,image/webp';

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

type Tab = 'look' | 'text' | 'lines' | 'signs' | 'show';
const letterTabs: [Tab, string][] = [['look', 'Design'], ['text', 'Text'], ['lines', 'Dates and points'], ['signs', 'Signatures'], ['show', 'Where and when']];
const simpleTabs: [Tab, string][] = [['text', 'Content'], ['show', 'Where and when']];

/** The first thing to fix, and the tab it is on. */
function findProblem({ design, ...draft }: NoticeDraft): { tab: Tab; text: string } | null {
  if (!draft.title.trim()) return { tab: 'text', text: design ? 'Enter the subject of this notice.' : 'Enter a title for this notice.' };
  if (draft.image_url && !isSafeLink(draft.image_url)) return { tab: design ? 'look' : 'text', text: 'The image address must start with https:// or /.' };
  if (draft.link_url && !isSafeLink(draft.link_url)) return { tab: 'text', text: 'The button link must start with https:// or /, such as /admissions.' };
  if (draft.link_label && !draft.link_url) return { tab: 'text', text: 'Add a link for the button, or clear the button text.' };
  if (design?.rows.some((row) => !row.label.trim() || !row.value.trim())) return { tab: 'lines', text: 'Fill in every row under Dates and details, or remove the empty ones.' };
  if (design?.points.some((point) => !point.text.trim())) return { tab: 'lines', text: 'Fill in every instruction, or remove the empty ones.' };
  if (draft.starts_at && draft.ends_at && draft.ends_at <= draft.starts_at) return { tab: 'show', text: 'The end time must be after the start time.' };
  return null;
}

function Options<Value extends string>({ label, value, options, onChange }: { label: string; value: Value; options: Record<Value, string>; onChange: (value: Value) => void }) {
  return <label className="admin-field"><span className="admin-field-label">{label}</span><select value={value} onChange={(event) => onChange(event.target.value as Value)}>{(Object.entries(options) as [Value, string][]).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>;
}

export default function NoticeEditor({ initial, saving, onCancel, onSave }: { initial: NoticeDraft; saving: boolean; onCancel: () => void; onSave: (draft: NoticeDraft) => void }) {
  const confirm = useConfirm();
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>(initial.design ? 'look' : 'text');
  const [preview, setPreview] = useState(false);
  const [savedDesign, setSavedDesign] = useState(initial.design ?? starterDesign);
  const change = (values: Partial<NoticeDraft>) => { setDraft((current) => ({ ...current, ...values })); setError(''); };
  const design = draft.design;
  const changeDesign = (values: Partial<NoticeDesign>) => { setDraft((current) => current.design ? { ...current, design: { ...current.design, ...values } } : current); setError(''); };
  const seconds = (value: string, max: number) => Math.min(max, Number(value.replace(/\D/g, '')) || 0);

  // Uploads can finish after the administrator has moved on, so these always build on the latest draft.
  const changeImage = (value: string) => { setDraft((current) => ({ ...current, image_url: value || null, image_file_id: current.image_url === value ? current.image_file_id : null })); setError(''); };
  const imageUploaded = (asset: { url: string; fileId: string }) => setDraft((current) => ({ ...current, image_url: asset.url, image_file_id: asset.fileId }));

  /** Each style keeps its own picture: a banner is not a logo. */
  function chooseStyle(letter: boolean) {
    if (letter === Boolean(design)) return;
    setTab(letter ? 'look' : 'text');
    if (letter) change({ design: savedDesign, image_url: null, image_file_id: null, message: draft.message || starterMessage, size: draft.size === 'medium' ? 'large' : draft.size });
    else { setSavedDesign(design ?? starterDesign); change({ design: null, image_url: null, image_file_id: null, message: draft.message === starterMessage ? '' : draft.message }); }
  }

  function check(next: () => void) {
    const issue = findProblem(draft);
    setError(issue?.text ?? '');
    if (issue) setTab(issue.tab);
    else next();
  }

  async function leave() {
    if (JSON.stringify(draft) !== JSON.stringify(initial) && !await confirm({ title: 'Leave without saving?', message: 'Your changes to this notice will be lost.', confirmLabel: 'Leave', cancelLabel: 'Keep editing', tone: 'danger' })) return;
    onCancel();
  }

  return <>
    <div className="admin-page-intro"><div><h2>{initial.id ? 'Edit notice' : 'Add notice'}</h2></div><button type="button" className="admin-btn admin-btn-outline" onClick={() => void leave()} disabled={saving}><ArrowLeft size={16}/>All notices</button></div>
    <div className={design ? 'notice-workspace' : undefined}>
    <form className="admin-card notice-editor" noValidate onSubmit={(event) => { event.preventDefault(); check(() => onSave(draft)); }}>
      <div className="notice-styles" role="group" aria-label="Notice style">
        <button type="button" aria-pressed={!design} onClick={() => chooseStyle(false)}><ImageIcon size={20} aria-hidden="true"/><b>Image or message</b></button>
        <button type="button" aria-pressed={Boolean(design)} onClick={() => chooseStyle(true)}><ScrollText size={20} aria-hidden="true"/><b>Academy letterhead</b></button>
      </div>
      <div className="notice-tabs" role="group" aria-label="Notice sections">{(design ? letterTabs : simpleTabs).map(([value, label]) => <button type="button" key={value} aria-pressed={tab === value} onClick={() => setTab(value)}>{label}</button>)}</div>

      {design && tab === 'look' && <section>
        <NoticeColorFields design={design} onChange={changeDesign}/>
        <ImageUploadField label="Logo" value={draft.image_url ?? ''} onChange={changeImage} onUploaded={imageUploaded} accept={imageTypes} compact fallback={letterLogo}/>
      </section>}

      {tab === 'text' && <section>
        {!design && <ImageUploadField label="Image" value={draft.image_url ?? ''} onChange={changeImage} onUploaded={imageUploaded} accept={imageTypes} compact helper="Optional. JPG, PNG or WebP, about 1200 pixels wide."/>}
        {design && <div className="notice-fields"><label className="admin-field"><span className="admin-field-label">Heading</span><input maxLength={40} value={design.heading} onChange={(event) => changeDesign({ heading: event.target.value })}/></label><label className="admin-field"><span className="admin-field-label">Line under the academy name</span><input maxLength={80} value={design.tagline} onChange={(event) => changeDesign({ tagline: event.target.value })}/></label></div>}
        <label className="admin-field"><span className="admin-field-label">{design ? 'Subject' : 'Title'}</span><input maxLength={120} value={draft.title} onChange={(event) => change({ title: event.target.value })} placeholder={design ? 'e.g. Monthly Holidays – January 2027' : 'e.g. Results will be out on 29 January 2027'}/></label>
        {design && <label className="admin-field"><span className="admin-field-label">Greeting</span><input maxLength={120} value={design.greeting} onChange={(event) => changeDesign({ greeting: event.target.value })}/></label>}
        <label className="admin-field"><span className="admin-field-label">Message <small>(optional)</small></span><textarea rows={4} maxLength={1000} value={draft.message} onChange={(event) => change({ message: event.target.value })}/></label>
        {!design && draft.image_url && <label className="admin-check"><input type="checkbox" checked={draft.show_text} onChange={(event) => change({ show_text: event.target.checked })}/><span>Show the title and message under the image. Turn this off if the image already says it all.</span></label>}
        {design && <label className="admin-field"><span className="admin-field-label">Line at the bottom</span><input maxLength={80} value={design.footer} onChange={(event) => changeDesign({ footer: event.target.value })}/></label>}
        <div className="notice-fields"><label className="admin-field"><span className="admin-field-label">Button text <small>(optional)</small></span><input maxLength={40} value={draft.link_label ?? ''} onChange={(event) => change({ link_label: event.target.value || null })} placeholder="e.g. Apply now"/></label><label className="admin-field"><span className="admin-field-label">Button link <small>(optional)</small></span><input maxLength={1000} value={draft.link_url ?? ''} onChange={(event) => change({ link_url: event.target.value.trim() || null })} placeholder="/admissions or https://…"/></label></div>
      </section>}

      {design && tab === 'lines' && <section><NoticeLineFields design={design} onChange={changeDesign}/></section>}
      {design && tab === 'signs' && <section><NoticeSignFields design={design} onChange={changeDesign}/></section>}

      {tab === 'show' && <section>
        <label className="admin-check"><input type="checkbox" checked={draft.is_published} onChange={(event) => change({ is_published: event.target.checked })}/><span>List on the Notices page. It stays there after the popup ends.</span></label>
        <label className="admin-check"><input type="checkbox" checked={draft.is_active} onChange={(event) => change({ is_active: event.target.checked })}/><span>Open as a popup on the website</span></label>
        <div className="notice-fields">
          <label className="admin-field"><span className="admin-field-label">Show from <small>(empty means now)</small></span><input type="datetime-local" value={toLocalInput(draft.starts_at)} onChange={(event) => change({ starts_at: fromLocalInput(event.target.value) })}/></label>
          <label className="admin-field"><span className="admin-field-label">Stop popup on <small>(empty means until you stop it)</small></span><input type="datetime-local" value={toLocalInput(draft.ends_at)} onChange={(event) => change({ ends_at: fromLocalInput(event.target.value) })}/></label>
        </div>
        {draft.is_active && <fieldset className="notice-lines">
          <legend>Popup settings</legend>
          <div className="notice-fields">
            <Options label="How often each visitor sees it" value={draft.frequency} options={frequencyOptions} onChange={(frequency) => change({ frequency })}/>
            <Options label="Opens on" value={draft.pages} options={pageOptions} onChange={(pages) => change({ pages })}/>
            <Options label="Position" value={draft.display} options={displayOptions} onChange={(display) => change({ display })}/>
            {draft.display === 'center' && <Options label="Size" value={draft.size} options={sizeOptions} onChange={(size) => change({ size })}/>}
            <label className="admin-field"><span className="admin-field-label">Open after (seconds)</span><input inputMode="numeric" value={draft.delay_seconds} onChange={(event) => change({ delay_seconds: seconds(event.target.value, 60) })}/></label>
            <label className="admin-field"><span className="admin-field-label">Close by itself after (seconds)</span><input inputMode="numeric" value={draft.auto_close_seconds} onChange={(event) => change({ auto_close_seconds: seconds(event.target.value, 120) })}/><small className="admin-field-hint">0 keeps it open until the visitor closes it.</small></label>
          </div>
        </fieldset>}
      </section>}

      <div className="notice-editor-actions">{error && <p className="admin-form-error" role="alert">{error}</p>}<button type="button" className="admin-btn admin-btn-outline" onClick={() => check(() => setPreview(true))}><Eye size={16}/>Preview</button><button type="submit" className="admin-btn admin-btn-primary" disabled={saving}><Save size={16}/>{saving ? 'Saving…' : 'Save notice'}</button></div>
    </form>
    {design && <aside className="notice-live" aria-label="Live preview"><h3>Live preview</h3><div><NoticeLetter title={draft.title || 'Subject of the notice'} message={draft.message} logo={draft.image_url} design={design}>{draft.link_url && <span className="letter-button">{draft.link_label || 'Read more'}</span>}</NoticeLetter></div></aside>}
    </div>
    {preview && <NoticeDialog notice={{ ...draft, id: draft.id ?? 'preview', updated_at: '' }} onClose={() => setPreview(false)}/>}
  </>;
}
