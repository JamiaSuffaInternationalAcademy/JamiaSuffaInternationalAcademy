'use client';

import { useState } from 'react';
import { Save } from 'lucide-react';
import { sendAdminRequest } from '@/components/admin/payments/shared';
import { useToast } from '@/components/admin/toast-provider';
import { isValidDonationAmount } from '@/lib/payment-fields';

export type DonationCategory = { slug: string; name: string; description: string; eligibility: string | null; suggested_amounts: number[]; is_visible: boolean; sort_order: number };
// Amounts stay as typed text while editing, so commas and part-typed numbers are kept.
type Draft = { name: string; description: string; eligibility: string; amounts: string; is_visible: boolean };

const publicSlugs = ['zakat', 'sadaqah', 'general'];
const toDraft = (category: DonationCategory): Draft => ({ name: category.name, description: category.description, eligibility: category.eligibility ?? '', amounts: category.suggested_amounts.join(', '), is_visible: category.is_visible });
const parseAmounts = (text: string) => text.split(',').map((value) => value.replace(/[₹\s]/g, '')).filter(Boolean).map(Number);

export default function CategoriesPanel({ categories, onSaved }: { categories: DonationCategory[]; onSaved: () => Promise<void> }) {
  const { toast } = useToast();
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [busy, setBusy] = useState('');
  const discard = (slug: string) => setDrafts((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== slug)));

  async function save(category: DonationCategory, draft: Draft) {
    const amounts = parseAmounts(draft.amounts);
    if (!draft.name.trim()) return toast('Enter a name for this category.', 'error');
    if (!amounts.length || !amounts.every(isValidDonationAmount)) return toast('Enter whole rupee suggested amounts of ₹1 or more, separated by commas, such as 10, 50, 100.', 'error');
    setBusy(category.slug);
    try {
      await sendAdminRequest('/api/admin/donation-categories', 'PATCH', { slug: category.slug, sort_order: category.sort_order, name: draft.name, description: draft.description, eligibility: draft.eligibility, suggested_amounts: amounts, is_visible: draft.is_visible }, 'Category could not be saved.');
      await onSaved();
      discard(category.slug);
      toast('Category saved.', 'success');
    } catch (reason) {
      toast(reason instanceof Error ? reason.message : 'Category could not be saved.', 'error');
    } finally {
      setBusy('');
    }
  }

  return <section className="admin-card">
    <div className="admin-card-head"><div><h2>Donation categories</h2><p className="admin-card-sub">These are the choices donors see on the donation page.</p></div></div>
    <div className="fee-type-list">{categories.filter((item) => publicSlugs.includes(item.slug)).map((category) => {
      const saved = toDraft(category);
      const draft = drafts[category.slug] ?? saved;
      const changed = JSON.stringify(draft) !== JSON.stringify(saved);
      const change = (values: Partial<Draft>) => setDrafts((current) => ({ ...current, [category.slug]: { ...draft, ...values } }));
      return <form className={`fee-type-row${changed ? ' is-changed' : ''}`} key={category.slug} onSubmit={(event) => { event.preventDefault(); void save(category, draft); }}>
        <div className="fee-type-title"><strong>{category.name}</strong><span>{category.suggested_amounts.map((amount) => `₹${amount.toLocaleString('en-IN')}`).join(' · ')}</span>{!category.is_visible && <span className="admin-status">Hidden</span>}</div>
        <div className="donation-type-fields">
          <label className="admin-field"><span className="admin-field-label">Name</span><input maxLength={120} value={draft.name} onChange={(event) => change({ name: event.target.value })}/></label>
          <label className="admin-field"><span className="admin-field-label">Suggested amounts (₹)</span><input value={draft.amounts} onChange={(event) => change({ amounts: event.target.value })} placeholder="1000, 2500, 5000"/></label>
          <label className="admin-field"><span className="admin-field-label">Description</span><textarea rows={3} maxLength={500} value={draft.description} onChange={(event) => change({ description: event.target.value })}/></label>
          <label className="admin-field"><span className="admin-field-label">Note for donors <small>(optional)</small></span><textarea rows={3} maxLength={500} value={draft.eligibility} onChange={(event) => change({ eligibility: event.target.value })}/></label>
        </div>
        <div className="fee-type-foot"><label className="admin-check"><input type="checkbox" checked={draft.is_visible} onChange={(event) => change({ is_visible: event.target.checked })}/><span>Show to donors</span></label>{changed && <div><button type="button" className="admin-btn admin-btn-outline" disabled={busy === category.slug} onClick={() => discard(category.slug)}>Undo</button><button type="submit" className="admin-btn admin-btn-primary" disabled={busy === category.slug}><Save size={16}/>{busy === category.slug ? 'Saving…' : 'Save changes'}</button></div>}</div>
      </form>;
    })}</div>
  </section>;
}
