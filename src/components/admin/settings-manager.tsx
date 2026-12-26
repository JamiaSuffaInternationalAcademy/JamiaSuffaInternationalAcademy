'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Camera,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Search,
  Share2,
  ThumbsUp,
  Trash2,
  Video,
} from 'lucide-react';
import { DEFAULT_SETTINGS, mergeSettings, type SiteSettings } from '@/lib/site-content';
import ImageUploadField from '@/components/admin/image-upload-field';
import { useToast } from '@/components/admin/toast-provider';

export default function SettingsManager() {
  const { success, error: toastError } = useToast();
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const response = await fetch('/api/admin/settings', { cache: 'no-store' });
      const result = await response.json() as { data?: SiteSettings; updated_at?: string | null; error?: string };
      if (!response.ok || !result.data) {
        setLoadError(result.error || 'Settings could not be loaded.');
        return;
      }
      setSettings(mergeSettings(result.data));
      setUpdatedAt(result.updated_at ?? null);
    } catch {
      setLoadError('Settings could not be loaded. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  function updateLink(index: number, key: 'label' | 'href', value: string) {
    setSettings((current) => ({
      ...current,
      navbar: {
        ...current.navbar,
        links: current.navbar.links.map((link, position) => (position === index ? { ...link, [key]: value } : link)),
      },
    }));
  }

  function moveLink(index: number, direction: -1 | 1) {
    setSettings((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.navbar.links.length) return current;
      const links = [...current.navbar.links];
      [links[index], links[target]] = [links[target], links[index]];
      return { ...current, navbar: { ...current.navbar, links } };
    });
  }

  function removeLink(index: number) {
    setSettings((current) => ({ ...current, navbar: { ...current.navbar, links: current.navbar.links.filter((_, position) => position !== index) } }));
  }

  function addLink() {
    setSettings((current) => {
      if (current.navbar.links.length >= 12) return current;
      return { ...current, navbar: { ...current.navbar, links: [...current.navbar.links, { label: '', href: '' }] } };
    });
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setFormError('');
    if (!settings.academyName.trim()) {
      setFormError('Academy name is required.');
      return;
    }
    if (!settings.contact.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.contact.email.trim())) {
      setFormError('Enter a valid contact email address.');
      return;
    }
    if (settings.navbar.links.some((link) => !link.label.trim() || !link.href.trim())) {
      setFormError('Every navigation link needs both a label and a destination.');
      return;
    }
    setSaving(true);
    try {
      const response = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: settings }),
      });
      const result = await response.json() as { data?: SiteSettings; updated_at?: string; error?: string };
      if (!response.ok || !result.data) {
        const message = result.error || 'Settings could not be saved.';
        setFormError(message);
        toastError(message);
        return;
      }
      setSettings(mergeSettings(result.data));
      setUpdatedAt(result.updated_at ?? new Date().toISOString());
      success('Website settings saved and published.');
    } catch {
      const message = 'Settings could not be saved. Check your connection and try again.';
      setFormError(message);
      toastError(message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="admin-page"><div className="admin-loading-card"><Loader2 className="admin-spin" size={22} /><span>Loading website settings…</span></div></div>;
  }

  if (loadError) {
    return (
      <div className="admin-page">
        <div className="admin-error-card">
          <AlertCircle size={24} />
          <h2>Unable to load settings</h2>
          <p>{loadError}</p>
          <button type="button" className="admin-btn admin-btn-primary" onClick={() => void load()}><RefreshCw size={15} />Try again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="admin-page-intro">
        <div>
          <p className="admin-eyebrow">Global website settings</p>
          <h2>Website settings & SEO</h2>
          <p>Manage academy branding, contact details, social links, navigation, footer and default search engine settings.</p>
        </div>
        <Link className="admin-btn admin-btn-outline" href="/" target="_blank" rel="noreferrer"><Globe size={15} />View website</Link>
      </div>

      <form className="admin-form admin-settings-form" onSubmit={save}>
        <section className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-eyebrow">Brand</p>
              <h2>Academy identity</h2>
              <p className="admin-card-sub">Used across the website header, footer, metadata and social profiles.</p>
            </div>
          </div>
          <div className="admin-form-grid">
            <label className="admin-field">
              <span className="admin-field-label">Academy name *</span>
              <input type="text" value={settings.academyName} onChange={(event) => setSettings((current) => ({ ...current, academyName: event.target.value }))} required />
            </label>
            <label className="admin-field">
              <span className="admin-field-label">Short name</span>
              <input type="text" value={settings.shortName} onChange={(event) => setSettings((current) => ({ ...current, shortName: event.target.value }))} />
            </label>
            <label className="admin-field admin-field-wide">
              <span className="admin-field-label">Trust name / affiliation</span>
              <input type="text" value={settings.trustName} onChange={(event) => setSettings((current) => ({ ...current, trustName: event.target.value }))} />
            </label>
            <div className="admin-field-wide">
              <ImageUploadField label="Academy logo" value={settings.logoUrl} onChange={(value) => setSettings((current) => ({ ...current, logoUrl: value }))} helper="Used in the website header, footer and admin sidebar. PNG with transparent or white background works best." />
            </div>
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-eyebrow">Contact information</p>
              <h2>How families reach you</h2>
              <p className="admin-card-sub">Displayed in the Contact page, footer and structured data.</p>
            </div>
          </div>
          <div className="admin-form-grid">
            <label className="admin-field">
              <span className="admin-field-label"><Mail size={14} />Email address *</span>
              <input type="email" value={settings.contact.email} onChange={(event) => setSettings((current) => ({ ...current, contact: { ...current.contact, email: event.target.value } }))} required />
            </label>
            <label className="admin-field">
              <span className="admin-field-label"><Phone size={14} />Phone number</span>
              <input type="text" value={settings.contact.phone} onChange={(event) => setSettings((current) => ({ ...current, contact: { ...current.contact, phone: event.target.value } }))} />
            </label>
            <label className="admin-field">
              <span className="admin-field-label">Phone link (tel:)</span>
              <input type="text" value={settings.contact.phoneHref} onChange={(event) => setSettings((current) => ({ ...current, contact: { ...current.contact, phoneHref: event.target.value } }))} placeholder="tel:+917011801298" />
              <small className="admin-field-hint">Used for click-to-call links on mobile.</small>
            </label>
            <label className="admin-field">
              <span className="admin-field-label"><Globe size={14} />Website URL</span>
              <input type="url" value={settings.contact.website} onChange={(event) => setSettings((current) => ({ ...current, contact: { ...current.contact, website: event.target.value } }))} />
            </label>
            <label className="admin-field admin-field-wide">
              <span className="admin-field-label"><MapPin size={14} />Campus address</span>
              <textarea rows={2} value={settings.contact.address} onChange={(event) => setSettings((current) => ({ ...current, contact: { ...current.contact, address: event.target.value } }))} />
            </label>
            <label className="admin-field admin-field-wide">
              <span className="admin-field-label">Google Maps link</span>
              <input type="url" value={settings.contact.maps} onChange={(event) => setSettings((current) => ({ ...current, contact: { ...current.contact, maps: event.target.value } }))} placeholder="https://www.google.com/maps/..." />
            </label>
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-eyebrow">Social channels</p>
              <h2>Social media links</h2>
              <p className="admin-card-sub">Leave a field empty to hide that platform from the website footer.</p>
            </div>
          </div>
          <div className="admin-form-grid">
            <label className="admin-field">
              <span className="admin-field-label"><Camera size={14} />Instagram URL</span>
              <input type="url" value={settings.socials.instagram} onChange={(event) => setSettings((current) => ({ ...current, socials: { ...current.socials, instagram: event.target.value } }))} placeholder="https://www.instagram.com/..." />
            </label>
            <label className="admin-field">
              <span className="admin-field-label"><ThumbsUp size={14} />Facebook URL</span>
              <input type="url" value={settings.socials.facebook} onChange={(event) => setSettings((current) => ({ ...current, socials: { ...current.socials, facebook: event.target.value } }))} placeholder="https://www.facebook.com/..." />
            </label>
            <label className="admin-field">
              <span className="admin-field-label"><Video size={14} />YouTube URL</span>
              <input type="url" value={settings.socials.youtube} onChange={(event) => setSettings((current) => ({ ...current, socials: { ...current.socials, youtube: event.target.value } }))} placeholder="https://www.youtube.com/@..." />
            </label>
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-eyebrow">Navigation</p>
              <h2>Header menu</h2>
              <p className="admin-card-sub">Links shown in the public website header and mobile menu.</p>
            </div>
            <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={addLink} disabled={settings.navbar.links.length >= 12}><Plus size={15} />Add link</button>
          </div>
          <div className="admin-link-editor">
            {settings.navbar.links.map((link, index) => (
              <div className="admin-link-row" key={index}>
                <span className="admin-order-badge">{index + 1}</span>
                <input type="text" aria-label={`Navigation link ${index + 1} label`} placeholder="Label" value={link.label} onChange={(event) => updateLink(index, 'label', event.target.value)} required />
                <input type="text" aria-label={`Navigation link ${index + 1} destination`} placeholder="/about-us" value={link.href} onChange={(event) => updateLink(index, 'href', event.target.value)} required />
                <div className="admin-link-row-actions">
                  <button type="button" className="admin-icon-btn" onClick={() => moveLink(index, -1)} disabled={index === 0} aria-label="Move link up"><ArrowUp size={15} /></button>
                  <button type="button" className="admin-icon-btn" onClick={() => moveLink(index, 1)} disabled={index === settings.navbar.links.length - 1} aria-label="Move link down"><ArrowDown size={15} /></button>
                  <button type="button" className="admin-icon-btn admin-danger-icon" onClick={() => removeLink(index)} aria-label="Remove link"><Trash2 size={15} /></button>
                </div>
              </div>
            ))}
          </div>
          <div className="admin-form-grid admin-cta-grid">
            <label className="admin-field">
              <span className="admin-field-label">Header button label</span>
              <input type="text" value={settings.navbar.ctaLabel} onChange={(event) => setSettings((current) => ({ ...current, navbar: { ...current.navbar, ctaLabel: event.target.value } }))} />
            </label>
            <label className="admin-field">
              <span className="admin-field-label">Header button link</span>
              <input type="text" value={settings.navbar.ctaHref} onChange={(event) => setSettings((current) => ({ ...current, navbar: { ...current.navbar, ctaHref: event.target.value } }))} placeholder="/admissions" />
            </label>
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-eyebrow">Footer</p>
              <h2>Footer & decorative wave</h2>
            </div>
            <span className="admin-stat-icon is-gold"><Share2 size={17} /></span>
          </div>
          <div className="admin-form-grid">
            <label className="admin-field admin-field-wide">
              <span className="admin-field-label">Footer description</span>
              <textarea rows={2} value={settings.footer.description} onChange={(event) => setSettings((current) => ({ ...current, footer: { ...current.footer, description: event.target.value } }))} />
            </label>
            <label className="admin-field">
              <span className="admin-field-label">Footer tagline</span>
              <input type="text" value={settings.footer.tagline} onChange={(event) => setSettings((current) => ({ ...current, footer: { ...current.footer, tagline: event.target.value } }))} />
            </label>
            <label className="admin-check admin-check-inline">
              <input type="checkbox" checked={settings.footer.showWave} onChange={(event) => setSettings((current) => ({ ...current, footer: { ...current.footer, showWave: event.target.checked } }))} />
              <span>Show decorative footer wave</span>
            </label>
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card-head">
            <div>
              <p className="admin-eyebrow">Search engines</p>
              <h2>Default SEO settings</h2>
              <p className="admin-card-sub">Page-specific SEO fields override these defaults when filled in.</p>
            </div>
            <span className="admin-stat-icon is-gold"><Search size={17} /></span>
          </div>
          <div className="admin-form-grid">
            <label className="admin-field admin-field-wide">
              <span className="admin-field-label">Default meta title</span>
              <input type="text" maxLength={160} value={settings.seo.defaultTitle} onChange={(event) => setSettings((current) => ({ ...current, seo: { ...current.seo, defaultTitle: event.target.value } }))} />
              <small className="admin-field-hint">{settings.seo.defaultTitle.length}/160 characters</small>
            </label>
            <label className="admin-field admin-field-wide">
              <span className="admin-field-label">Default meta description</span>
              <textarea rows={2} maxLength={320} value={settings.seo.defaultDescription} onChange={(event) => setSettings((current) => ({ ...current, seo: { ...current.seo, defaultDescription: event.target.value } }))} />
              <small className="admin-field-hint">{settings.seo.defaultDescription.length}/320 characters</small>
            </label>
            <label className="admin-field">
              <span className="admin-field-label">Production site URL</span>
              <input type="url" value={settings.seo.siteUrl} onChange={(event) => setSettings((current) => ({ ...current, seo: { ...current.seo, siteUrl: event.target.value } }))} placeholder="https://www.jamiasuffa.com" />
              <small className="admin-field-hint">Used for canonical URLs and social sharing.</small>
            </label>
            <div className="admin-field">
              <ImageUploadField label="Default social share image" value={settings.seo.defaultOgImage} onChange={(value) => setSettings((current) => ({ ...current, seo: { ...current.seo, defaultOgImage: value } }))} helper="Recommended 1200×630 image used when a page has no own share image." />
            </div>
            <label className="admin-check admin-field-wide">
              <input type="checkbox" checked={settings.seo.allowIndexing} onChange={(event) => setSettings((current) => ({ ...current, seo: { ...current.seo, allowIndexing: event.target.checked } }))} />
              <span>Allow search engines to index the public website</span>
            </label>
          </div>
        </section>

        {formError && <p className="admin-form-error" role="alert"><AlertCircle size={15} />{formError}</p>}
        <div className="admin-sticky-save">
          <span>{updatedAt ? `Last saved ${new Date(updatedAt).toLocaleString('en-IN')}` : 'Changes are published immediately after saving.'}</span>
          <div>
            <button type="button" className="admin-btn admin-btn-outline" onClick={() => void load()} disabled={saving}><RefreshCw size={15} />Reload</button>
            <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
              {saving ? <Loader2 size={16} className="admin-spin" /> : <Save size={16} />}
              {saving ? 'Saving…' : 'Save website settings'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
