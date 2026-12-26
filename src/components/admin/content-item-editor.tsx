'use client';

import { FormEvent, useState } from 'react';
import { Eye, EyeOff, Save, Trash2 } from 'lucide-react';

export type EditableItem = {
  id: string;
  page_slug: string;
  section: string;
  title: string;
  body: string;
  media_url: string | null;
  media_file_id: string | null;
  sort_order: number;
  is_visible: boolean;
};

export default function ContentItemEditor({ item, onChanged }: {
  item: EditableItem;
  onChanged: (message: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function update(fields: Record<string, unknown>) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/content/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      });
      if (!response.ok) {
        const result = await response.json() as { error?: string };
        throw new Error(result.error || 'Could not update this item.');
      }
      setEditing(false);
      await onChanged('Content item updated.');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not update this item.');
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await update({
      title: form.get('title'),
      body: form.get('body'),
      media_url: form.get('media_url'),
      sort_order: Number(form.get('sort_order')),
    });
  }

  async function remove() {
    if (!window.confirm('Delete this content item?')) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/content/${item.id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Could not delete this item.');
      await onChanged('Content item deleted.');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not delete this item.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className={`admin-item ${item.is_visible ? '' : 'is-hidden'}`}>
      <div>
        <span className="admin-item-label">{item.section} · Order {item.sort_order}</span>
        {editing ? (
          <form className="admin-form" onSubmit={save}>
            <label>Title<input name="title" defaultValue={item.title} maxLength={160} required /></label>
            <label>Description<textarea name="body" defaultValue={item.body} maxLength={5000} rows={3} /></label>
            <label>Media URL<input name="media_url" defaultValue={item.media_url ?? ''} maxLength={1000} /></label>
            <label>Sort order<input name="sort_order" type="number" defaultValue={item.sort_order} required /></label>
            <div className="admin-item-actions">
              <button className="admin-secondary-button" type="submit" disabled={busy}><Save size={16} />Save item</button>
              <button type="button" onClick={() => setEditing(false)} disabled={busy}>Cancel</button>
            </div>
          </form>
        ) : (
          <><h3>{item.title}</h3><p>{item.body}</p>{item.media_url && <small>{item.media_url}</small>}</>
        )}
        {error && <p className="admin-form-error" role="alert">{error}</p>}
      </div>
      <div className="admin-item-actions">
        <button type="button" onClick={() => setEditing(true)} disabled={busy || editing}>Edit</button>
        <button type="button" onClick={() => void update({ is_visible: !item.is_visible })} disabled={busy}>
          {item.is_visible ? <Eye size={16} /> : <EyeOff size={16} />}{item.is_visible ? 'Visible' : 'Hidden'}
        </button>
        <button className="admin-danger-button" type="button" onClick={() => void remove()} disabled={busy}><Trash2 size={16} />Delete</button>
      </div>
    </article>
  );
}
