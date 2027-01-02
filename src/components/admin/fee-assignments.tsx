'use client';

import { useCallback, useEffect, useState } from 'react';

type Category = { slug: string; name: string };
type Assignment = { id: string; admission_number: string; guardian_email: string; fee_category_slug: string; billing_period: string; amount_paise: number };

export default function FeeAssignments({ categories }: { categories: Category[] }) {
  const [admission, setAdmission] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('');
  const [period, setPeriod] = useState('');
  const [amount, setAmount] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Assignment[]>([]);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    const response = await fetch(`/api/admin/fee-assignments?${new URLSearchParams({ search, page: String(page) })}`, { cache: 'no-store' });
    const result = await response.json() as { data?: Assignment[]; total?: number; error?: string };
    if (!response.ok) throw new Error(result.error || 'Fee assignments could not be loaded.');
    setRows(result.data ?? []); setTotal(result.total ?? 0);
  }, [page, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load().catch((error: unknown) => setMessage(error instanceof Error ? error.message : 'Fee assignments could not be loaded.')), 200);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/admin/fee-assignments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ admission_number: admission, guardian_email: email, fee_category_slug: category, billing_period: period, amount_rupees: Number(amount) }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Fee assignment could not be saved.');
      setAdmission(''); setEmail(''); setPeriod(''); setAmount('');
      setMessage('Assignment saved. Share its code privately with the guardian.');
      if (page !== 1 || search) { setPage(1); setSearch(''); } else await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Fee assignment could not be saved.'); }
    finally { setBusy(false); }
  }

  return <section className="admin-card"><div className="admin-card-head"><div><h2>Online fee assignments</h2><p className="admin-card-sub">Assign a charge for a student and billing period, then share its code privately with the guardian. Check existing manual payments before assigning a charge.</p></div></div><form className="admin-form" onSubmit={submit}><label>Admission number<input required maxLength={60} value={admission} onChange={(event) => setAdmission(event.target.value)}/></label><label>Guardian email<input required type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)}/></label><label>Fee type<select required value={category} onChange={(event) => setCategory(event.target.value)}><option value="">Choose a fee type</option>{categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label><label>Billing period<input required maxLength={80} placeholder="e.g. 2027-01" value={period} onChange={(event) => setPeriod(event.target.value)}/></label><label>Amount (INR)<input required type="number" min="100" max="10000000" step="1" value={amount} onChange={(event) => setAmount(event.target.value)}/></label><button className="admin-btn admin-btn-primary" type="submit" disabled={busy}>{busy ? 'Saving...' : 'Add assignment'}</button></form>{message && <p role="status">{message}</p>}<label>Search admission number<input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }}/></label><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Admission</th><th>Guardian email</th><th>Fee type</th><th>Period</th><th>Amount</th><th>Assignment code</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.admission_number}</td><td>{row.guardian_email}</td><td>{categories.find((item) => item.slug === row.fee_category_slug)?.name ?? row.fee_category_slug}</td><td>{row.billing_period}</td><td>Rs {(row.amount_paise / 100).toLocaleString('en-IN')}</td><td>{row.id}</td></tr>)}</tbody></table>{!rows.length && <p>No assignments found.</p>}<div className="admin-pagination"><span>{total} assignments</span><div><button type="button" className="admin-btn admin-btn-sm admin-btn-outline" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button><span className="admin-page-indicator">{page}</span><button type="button" className="admin-btn admin-btn-sm admin-btn-outline" disabled={page * 20 >= total} onClick={() => setPage((current) => current + 1)}>Next</button></div></div></div></section>;
}
