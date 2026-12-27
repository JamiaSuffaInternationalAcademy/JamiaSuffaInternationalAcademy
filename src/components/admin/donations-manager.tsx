'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download, Landmark, Loader2, ReceiptText, Tags } from 'lucide-react';
import CategoriesPanel, { type DonationCategory } from '@/components/admin/donations/categories-panel';
import BankPanel from '@/components/admin/payments/bank-panel';
import PaymentsPanel from '@/components/admin/payments/payments-panel';
import { toConfigForm, type PaymentConfigForm } from '@/components/admin/payments/shared';

type Tab = 'payments' | 'types' | 'bank';
type Settings = { config: PaymentConfigForm; categories: DonationCategory[] };

const tabs = [
  { value: 'payments', label: 'Donations', Icon: ReceiptText },
  { value: 'types', label: 'Categories', Icon: Tags },
  { value: 'bank', label: 'Bank and QR', Icon: Landmark },
] as const;

async function fetchSettings(signal?: AbortSignal): Promise<Settings> {
  const response = await fetch('/api/admin/donation-config', { cache: 'no-store', signal });
  const result = await response.json() as { payment?: Parameters<typeof toConfigForm>[0]; categories?: DonationCategory[]; error?: string };
  if (!response.ok) throw new Error(result.error || 'Donation settings could not be loaded.');
  return { config: toConfigForm(result.payment), categories: result.categories ?? [] };
}

export default function DonationsManager() {
  const [tab, setTab] = useState<Tab>('payments');
  const [settings, setSettings] = useState<Settings | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchSettings(controller.signal).then(setSettings).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);

  const refresh = useCallback(async () => { setSettings(await fetchSettings()); setFailed(false); }, []);
  const waiting = failed
    ? <section className="admin-card admin-empty" role="alert"><p>Donation settings could not be loaded.</p><button type="button" className="admin-btn admin-btn-outline" onClick={() => void refresh().catch(() => setFailed(true))}>Try again</button></section>
    : <section className="admin-card admin-loading-inline" role="status"><Loader2 size={20} className="admin-spin"/>Loading donation settings…</section>;

  // Panels stay mounted so unsaved edits and filters survive a tab change.
  return <div className="admin-page donations-admin-page">
    <div className="admin-page-intro"><div><h2>Donations</h2><p>Check each UTR against the bank statement, then approve it to issue the receipt.</p></div><a className="admin-btn admin-btn-outline" href="/api/admin/donations/export"><Download size={16}/>Export CSV</a></div>
    <div className="admin-tabs fee-tabs" role="group" aria-label="Donation management sections">{tabs.map(({ value, label, Icon }) => <button type="button" key={value} className={tab === value ? 'is-active' : ''} aria-pressed={tab === value} onClick={() => setTab(value)}><Icon size={16} aria-hidden="true"/>{label}</button>)}</div>
    <div hidden={tab !== 'payments'}><PaymentsPanel kind="donation" categories={settings?.categories ?? []}/></div>
    <div hidden={tab !== 'types'}>{settings ? <CategoriesPanel categories={settings.categories} onSaved={refresh}/> : waiting}</div>
    <div hidden={tab !== 'bank'}>{settings ? <BankPanel kind="donation" saved={settings.config} onSaved={refresh}/> : waiting}</div>
  </div>;
}
