'use client';

import { useState } from 'react';
import { Plus, Save } from 'lucide-react';
import { type FeeCategory } from '@/components/admin/fees/shared';
import { rupees, sendAdminRequest } from '@/components/admin/payments/shared';
import { useToast } from '@/components/admin/toast-provider';
import { AMOUNT_HINT, isValidAmount } from '@/lib/payment-fields';

const feeTypes = [['monthly', 'Monthly'], ['admission', 'Admission'], ['academic', 'Academic'], ['other', 'Other']];
const isFixed = (category: FeeCategory) => !category.is_amount_editable;
const toSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');

function problem(category: FeeCategory) {
  if (!category.name.trim()) return 'Enter a name for this fee.';
  if (isFixed(category) && !isValidAmount((category.amount_paise ?? 0) / 100)) return AMOUNT_HINT;
  return '';
}

function CategoryFields({ category, onChange }: { category: FeeCategory; onChange: (category: FeeCategory) => void }) {
  return <div className="fee-type-fields">
    <label className="admin-field"><span className="admin-field-label">Name</span><input maxLength={120} value={category.name} onChange={(event) => onChange({ ...category, name: event.target.value })} placeholder="e.g. Transport fees"/></label>
    <label className="admin-field"><span className="admin-field-label">Group</span><select value={category.fee_type} onChange={(event) => onChange({ ...category, fee_type: event.target.value })}>{feeTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
    <label className="admin-field"><span className="admin-field-label">Amount</span><select value={isFixed(category) ? 'fixed' : 'open'} onChange={(event) => onChange({ ...category, is_amount_editable: event.target.value === 'open' })}><option value="open">Parent enters amount</option><option value="fixed">Suggested amount</option></select></label>
    {isFixed(category) && <label className="admin-field"><span className="admin-field-label">Suggested amount (₹)</span><input inputMode="numeric" value={category.amount_paise ? String(category.amount_paise / 100) : ''} onChange={(event) => { const digits = event.target.value.replace(/\D/g, '').slice(0, 8); onChange({ ...category, amount_paise: digits ? Number(digits) * 100 : null }); }} placeholder="e.g. 2500"/></label>}
  </div>;
}

export default function CategoriesPanel({ categories, onSaved }: { categories: FeeCategory[]; onSaved: () => Promise<void> }) {
  const { toast } = useToast();
  const [drafts, setDrafts] = useState<Record<string, FeeCategory>>({});
  const [adding, setAdding] = useState<FeeCategory | null>(null);
  const [busy, setBusy] = useState('');

  async function save(category: FeeCategory, isNew: boolean) {
    const issue = problem(category);
    if (issue) return toast(issue, 'error');
    const slug = isNew ? toSlug(category.name) : category.slug;
    if (!slug) return toast('Use English letters or numbers in the name.', 'error');
    if (isNew && categories.some((item) => item.slug === slug)) return toast('A fee with this name already exists.', 'error');
    setBusy(isNew ? 'new' : slug);
    try {
      // Creating takes the amount in rupees; updating takes paise.
      if (isNew) await sendAdminRequest('/api/admin/fees', 'POST', { ...category, slug, amount_paise: isFixed(category) && category.amount_paise ? category.amount_paise / 100 : null }, 'Fee type could not be added.');
      else await sendAdminRequest('/api/admin/fees', 'PATCH', { action: 'category', ...category }, 'Fee type could not be saved.');
      await onSaved();
      if (isNew) setAdding(null);
      else setDrafts((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== slug)));
      toast(isNew ? 'Fee type added.' : 'Fee type saved.', 'success');
    } catch (reason) {
      toast(reason instanceof Error ? reason.message : 'Fee type could not be saved.', 'error');
    } finally {
      setBusy('');
    }
  }

  function startAdding() {
    setAdding({ slug: '', name: '', description: '', fee_type: 'other', amount_paise: null, is_amount_editable: true, is_visible: true, sort_order: Math.max(0, ...categories.map((item) => item.sort_order)) + 1 });
  }

  return <section className="admin-card">
    <div className="admin-card-head"><div><h2>Fee types</h2><p className="admin-card-sub">Parents can change suggested amounts on the fee payment page.</p></div>{!adding && <button type="button" className="admin-btn admin-btn-outline" onClick={startAdding}><Plus size={16}/>Add fee type</button>}</div>
    {adding && <form className="fee-type-row is-new" onSubmit={(event) => { event.preventDefault(); void save(adding, true); }}><CategoryFields category={adding} onChange={setAdding}/><div className="fee-type-foot"><span/><div><button type="button" className="admin-btn admin-btn-outline" disabled={busy === 'new'} onClick={() => setAdding(null)}>Cancel</button><button type="submit" className="admin-btn admin-btn-primary" disabled={busy === 'new'}><Plus size={16}/>{busy === 'new' ? 'Adding…' : 'Add fee type'}</button></div></div></form>}
    <div className="fee-type-list">{categories.map((saved) => {
      const category = drafts[saved.slug] ?? saved;
      const changed = JSON.stringify(category) !== JSON.stringify(saved);
      return <form className={`fee-type-row${changed ? ' is-changed' : ''}`} key={saved.slug} onSubmit={(event) => { event.preventDefault(); void save(category, false); }}>
        <div className="fee-type-title"><strong>{saved.name}</strong><span>{isFixed(saved) && saved.amount_paise ? rupees(saved.amount_paise) : 'Parent enters amount'}</span>{!saved.is_visible && <span className="admin-status">Hidden</span>}</div>
        <CategoryFields category={category} onChange={(next) => setDrafts((current) => ({ ...current, [saved.slug]: next }))}/>
        <div className="fee-type-foot"><label className="admin-check"><input type="checkbox" checked={category.is_visible} onChange={(event) => setDrafts((current) => ({ ...current, [saved.slug]: { ...category, is_visible: event.target.checked } }))}/><span>Show to parents</span></label>{changed && <div><button type="button" className="admin-btn admin-btn-outline" disabled={busy === saved.slug} onClick={() => setDrafts((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== saved.slug)))}>Undo</button><button type="submit" className="admin-btn admin-btn-primary" disabled={busy === saved.slug}><Save size={16}/>{busy === saved.slug ? 'Saving…' : 'Save changes'}</button></div>}</div>
      </form>;
    })}</div>
    {!categories.length && !adding && <div className="admin-empty"><p>No fee types yet. Add one so parents can pay online.</p></div>}
  </section>;
}
