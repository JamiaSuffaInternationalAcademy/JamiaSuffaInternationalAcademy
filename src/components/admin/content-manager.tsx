'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEFAULT_PAGE_CONTENT,
  ICON_OPTIONS,
  PAGE_LABELS,
  PAGE_SECTIONS,
  PAGE_SLUGS,
  SECTION_LABELS,
  contentBool,
  contentText,
  getPageContent,
  type PageContentValue,
  type PageSlug,
} from '@/lib/site-content';
import ImageUploadField from '@/components/admin/image-upload-field';
import { useToast } from '@/components/admin/toast-provider';
import { useConfirm } from '@/components/admin/confirm-dialog';

type PageRecord = {
  slug: string;
  title: string;
  content: Record<string, unknown>;
  seo_title: string | null;
  seo_description: string | null;
  seo_canonical: string | null;
  seo_og_image: string | null;
  seo_noindex: boolean;
  is_published: boolean;
};

type ContentItem = {
  id: string;
  page_slug: string;
  section: string;
  title: string;
  body: string;
  media_url: string | null;
  media_file_id: string | null;
  metadata: Record<string, unknown>;
  sort_order: number;
  is_visible: boolean;
  created_at: string;
};

type MetaFieldDef = {
  key: string;
  label: string;
  type?: 'text' | 'textarea' | 'select' | 'checkbox';
  options?: readonly { value: string; label: string }[];
  placeholder?: string;
  helper?: string;
  wide?: boolean;
};

type SectionConfig = {
  description: string;
  titleLabel?: string;
  titlePlaceholder?: string;
  bodyLabel?: string;
  bodyPlaceholder?: string;
  mediaLabel?: string;
  mediaHelper?: string;
  meta: MetaFieldDef[];
};

const ICON_META_FIELD: MetaFieldDef = {
  key: 'icon',
  label: 'Icon',
  type: 'select',
  options: ICON_OPTIONS,
};

const PAGE_DESCRIPTIONS: Record<PageSlug, string> = {
  home: 'Hero, highlights, statistics, campus facilities and community testimonials.',
  'about-us': 'Story, vision, mission, values and academy history timeline.',
  academics: 'Academic approach, curriculum, subjects, teaching method and daily schedule.',
  programs: 'Program cards shown on the Programs page and homepage.',
  gallery: 'Photos and videos shown in the academy gallery.',
  admissions: 'Admission highlights, eligibility, application steps and required documents.',
  boarding: 'Residential boarding, boarding/non-boarding options and students’ daily life.',
  'campus-facilities': 'Hostel, classrooms, dining, library, prayer, study and daily-life facilities.',
  contact: 'Contact page hero and form copy, plus contact details in Website Settings.',
  donate: 'Manage donation terms and support contacts. Verify legal and registration details before making terms visible.',
};

const SECTION_CONFIGS: Record<string, SectionConfig> = {
  donation_terms: {
    description: 'Add and order terms after confirming the trust’s registration, current law and receipt process. Keep unverified items hidden.',
    titleLabel: 'Term heading',
    bodyLabel: 'Term details',
    meta: [],
  },
  donation_support: {
    description: 'Manage the donation support contacts. Academy email and phone use the current Website Settings.',
    titleLabel: 'Contact label',
    bodyLabel: 'Email address or phone number (for a custom contact)',
    meta: [{ key: 'contact_type', label: 'Contact type', type: 'select', options: [
      { value: 'site_email', label: 'Academy email from Website Settings' },
      { value: 'site_phone', label: 'Academy phone from Website Settings' },
      { value: 'email', label: 'Custom email' },
      { value: 'phone', label: 'Custom phone' },
    ] }],
  },
  hero_banners: {
    description: 'The first banner shown at the top of the homepage. Keep one primary banner for a focused experience.',
    titleLabel: 'Headline',
    titlePlaceholder: 'Nurturing knowledge. Building character.',
    bodyLabel: 'Intro text',
    bodyPlaceholder: 'A centre of quality education rooted in Islamic values...',
    mediaLabel: 'Banner image',
    meta: [
      { key: 'kicker', label: 'Kicker (small text above headline)', wide: true },
      { key: 'accent', label: 'Highlighted headline phrase' },
      { key: 'cta_label', label: 'Primary button label' },
      { key: 'cta_href', label: 'Primary button link' },
      { key: 'secondary_label', label: 'Secondary button label' },
      { key: 'secondary_href', label: 'Secondary button link' },
    ],
  },
  highlights: {
    description: 'Feature cards highlighting what makes the academy different.',
    titleLabel: 'Title',
    bodyLabel: 'Description',
    meta: [ICON_META_FIELD],
  },
  stats: {
    description: 'Key academy numbers shown in the statistics bar.',
    titleLabel: 'Label',
    titlePlaceholder: 'Years of service',
    bodyLabel: 'Supporting note (optional)',
    meta: [{ key: 'value', label: 'Value', placeholder: '15+' }, { key: 'suffix', label: 'Suffix (optional)', placeholder: '+' }],
  },
  facilities: {
    description: 'Campus facilities shown on the homepage.',
    titleLabel: 'Facility name',
    bodyLabel: 'Description',
    mediaLabel: 'Facility image',
    meta: [ICON_META_FIELD],
  },
  testimonials: {
    description: 'Quotes from parents, students and the community.',
    titleLabel: 'Author name',
    bodyLabel: 'Testimonial quote',
    mediaLabel: 'Author photo (optional)',
    meta: [
      { key: 'role', label: 'Role / relationship', placeholder: 'Parent, Class 5' },
      { key: 'program', label: 'Program (optional)' },
    ],
  },
  programs: {
    description: 'Program cards shown across the website.',
    titleLabel: 'Program name',
    bodyLabel: 'Description',
    mediaLabel: 'Program image',
    meta: [
      ICON_META_FIELD,
      { key: 'tag', label: 'Badge (optional)', placeholder: 'Deeni + Dunyawi' },
      { key: 'duration', label: 'Duration / level (optional)' },
      { key: 'href', label: 'Card link', placeholder: '/admissions' },
    ],
  },
  gallery: {
    description: 'Images and videos for the gallery. Videos should use an MP4 or WebM upload.',
    titleLabel: 'Caption',
    bodyLabel: 'Description (optional)',
    mediaLabel: 'Photo or video',
    mediaHelper: 'Upload an image or MP4/WebM video, or paste an existing URL.',
    meta: [
      {
        key: 'media_type',
        label: 'Media type',
        type: 'select',
        options: [{ value: 'image', label: 'Image' }, { value: 'video', label: 'Video' }],
      },
      { key: 'category', label: 'Category', placeholder: 'Campus / Learning / Events' },
    ],
  },
  values: {
    description: 'Core values that guide the academy.',
    titleLabel: 'Value name',
    bodyLabel: 'Description',
    meta: [ICON_META_FIELD],
  },
  history: {
    description: 'Milestones in the academy journey.',
    titleLabel: 'Milestone title',
    bodyLabel: 'Description',
    meta: [{ key: 'year', label: 'Year / period', placeholder: '2024' }],
  },
  subjects: {
    description: 'Subjects students learn at the academy.',
    titleLabel: 'Subject',
    bodyLabel: 'Description',
    meta: [ICON_META_FIELD],
  },
  methodology: {
    description: 'Teaching methods and classroom approach.',
    titleLabel: 'Method title',
    bodyLabel: 'Description',
    meta: [ICON_META_FIELD, { key: 'step', label: 'Step / number', placeholder: '01' }],
  },
  objectives: {
    description: 'What the academy aims to nurture in students.',
    titleLabel: 'Objective',
    bodyLabel: 'Description',
    meta: [ICON_META_FIELD],
  },
  schedule: {
    description: 'A typical day at the academy.',
    titleLabel: 'Activity',
    bodyLabel: 'Description',
    meta: [ICON_META_FIELD, { key: 'time', label: 'Time', placeholder: '08:00 AM' }],
  },
  eligibility: {
    description: 'Who can apply for admission.',
    titleLabel: 'Criterion',
    bodyLabel: 'Description',
    meta: [ICON_META_FIELD],
  },
  steps: {
    description: 'The admission application procedure.',
    titleLabel: 'Step title',
    bodyLabel: 'Description',
    meta: [{ key: 'step', label: 'Step number', placeholder: '01' }],
  },
  documents: {
    description: 'Documents families should bring when visiting.',
    titleLabel: 'Document',
    bodyLabel: 'Note (optional)',
    meta: [ICON_META_FIELD],
  },
  boarding_options: {
    description: 'Boarding and non-boarding education options shown on the boarding journey.',
    titleLabel: 'Option name',
    bodyLabel: 'Option description',
    meta: [ICON_META_FIELD, { key: 'href', label: 'CTA link', placeholder: '/admissions#enquiry' }],
  },
  boarding_facilities: {
    description: 'Residential accommodation, meals, care, supervision and tarbiyat cards.',
    titleLabel: 'Facility name',
    bodyLabel: 'Facility description',
    mediaLabel: 'Facility image',
    meta: [ICON_META_FIELD, { key: 'alt', label: 'Image alt text' }],
  },
  boarding_daily_life: {
    description: 'The routines and support that shape students’ daily life.',
    titleLabel: 'Daily-life activity',
    bodyLabel: 'Description',
    mediaLabel: 'Optional image',
    meta: [ICON_META_FIELD, { key: 'time', label: 'Time / period' }],
  },
  admission_options: {
    description: 'Admission routes parents can choose between.',
    titleLabel: 'Admission option',
    bodyLabel: 'Option description',
    meta: [ICON_META_FIELD, { key: 'href', label: 'CTA link', placeholder: '#enquiry' }],
  },
  campus_facilities: {
    description: 'Dedicated cards for hostel, classrooms, dining, library, prayer and study facilities.',
    titleLabel: 'Facility name',
    bodyLabel: 'Facility description',
    mediaLabel: 'Facility photograph',
    meta: [ICON_META_FIELD, { key: 'alt', label: 'Image alt text' }],
  },
  campus_daily_life: {
    description: 'Students’ daily life and learning environment cards.',
    titleLabel: 'Daily-life section',
    bodyLabel: 'Description',
    mediaLabel: 'Optional photograph',
    meta: [ICON_META_FIELD, { key: 'alt', label: 'Image alt text' }],
  },
};

const FALLBACK_SECTION_CONFIG: SectionConfig = {
  description: 'Manage items in this section.',
  titleLabel: 'Title',
  bodyLabel: 'Description',
  mediaLabel: 'Media',
  meta: [],
};

const FIELD_LABEL_OVERRIDES: Record<string, string> = {
  cta: 'CTA',
  seo: 'SEO',
  faq: 'FAQ',
  url: 'URL',
  hero_image: 'Hero image',
  about_image: 'About image',
  facilities_image: 'Facilities image',
  admissions_image: 'Admissions banner image',
  identity_image: 'Identity section image',
  curriculum_image: 'Curriculum image',
  islamic_image: 'Islamic studies image',
  sidebar_image: 'Admissions sidebar image',
  hero_cta_primary_label: 'Hero primary button label',
  hero_cta_primary_href: 'Hero primary button link',
  hero_cta_secondary_label: 'Hero secondary button label',
  hero_cta_secondary_href: 'Hero secondary button link',
  hero_donate_label: 'Hero donation button label',
  admissions_cta_label: 'Admissions button label',
  admissions_cta_href: 'Admissions button link',
  admissions_open: 'Admissions are currently open',
  admission_session: 'Admission session',
  terms_intro: 'Donation terms introduction',
  islamic_points: 'Islamic studies highlights (one per line)',
  vision: 'Vision statement',
  mission: 'Mission statement',
  objective: 'Objective statement',
};

function fieldLabel(key: string) {
  if (FIELD_LABEL_OVERRIDES[key]) return FIELD_LABEL_OVERRIDES[key];
  return key
    .split('_')
    .map((word) => (word === 'deeni' || word === 'dunyawi' ? word[0].toUpperCase() + word.slice(1) : word[0]?.toUpperCase() + word.slice(1)))
    .join(' ');
}

function isImageField(key: string) {
  return key.endsWith('_image');
}

function isTextareaField(key: string) {
  return /(body|intro|vision|mission|objective|note|points|description|curriculum)/.test(key) && !/(label|href|kicker|title|accent)$/.test(key);
}

function metaString(item: ContentItem, key: string) {
  const value = item.metadata?.[key];
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
}

function defaultMeta(section: string) {
  const config = SECTION_CONFIGS[section] ?? FALLBACK_SECTION_CONFIG;
  const meta: Record<string, string | boolean> = {};
  for (const field of config.meta) {
    if (field.key === 'icon') meta.icon = 'book-open';
    else if (field.key === 'media_type') meta.media_type = 'image';
    else if (field.type === 'select') meta[field.key] = field.options?.[0]?.value ?? '';
    else meta[field.key] = '';
  }
  return meta;
}

type Draft = {
  title: string;
  body: string;
  media_url: string;
  media_file_id: string;
  is_visible: boolean;
  sort_order: number;
  metadata: Record<string, string | boolean>;
};

function makeDraft(section: string, item?: ContentItem): Draft {
  if (!item) {
    return { title: '', body: '', media_url: '', media_file_id: '', is_visible: section !== 'donation_terms', sort_order: 0, metadata: defaultMeta(section) };
  }
  const config = SECTION_CONFIGS[section] ?? FALLBACK_SECTION_CONFIG;
  const metadata = defaultMeta(section);
  for (const field of config.meta) {
    const value = item.metadata?.[field.key];
    if (field.type === 'checkbox') metadata[field.key] = Boolean(value);
    else if (typeof value === 'string' || typeof value === 'number') metadata[field.key] = String(value);
  }
  return {
    title: item.title,
    body: item.body,
    media_url: item.media_url ?? '',
    media_file_id: item.media_file_id ?? '',
    is_visible: item.is_visible,
    sort_order: item.sort_order,
    metadata,
  };
}

function ItemEditorModal({
  pageSlug,
  section,
  item,
  onClose,
  onSaved,
}: {
  pageSlug: string;
  section: string;
  item?: ContentItem;
  onClose: () => void;
  onSaved: (item: ContentItem, created: boolean) => void;
}) {
  const config = SECTION_CONFIGS[section] ?? FALLBACK_SECTION_CONFIG;
  const { success, error: toastError } = useToast();
  const [draft, setDraft] = useState<Draft>(() => makeDraft(section, item));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (!draft.title.trim()) {
      setError(`${config.titleLabel ?? 'Title'} is required.`);
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        title: draft.title,
        body: draft.body,
        media_url: draft.media_url || null,
        media_file_id: draft.media_file_id || null,
        metadata: draft.metadata,
        is_visible: draft.is_visible,
      };
      if (item) payload.sort_order = Number.isFinite(draft.sort_order) ? draft.sort_order : item.sort_order;

      const response = await fetch(item ? `/api/admin/content/${item.id}` : '/api/admin/content', {
        method: item ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item ? payload : { ...payload, type: 'item', page_slug: pageSlug, section }),
      });
      const result = await response.json() as { data?: ContentItem; error?: string };
      if (!response.ok || !result.data) {
        const message = result.error || 'Content could not be saved.';
        setError(message);
        toastError(message);
        return;
      }
      success(item ? 'Content item updated.' : 'Content item added.');
      onSaved(result.data, !item);
    } catch {
      const message = 'Unable to reach the server. Please try again.';
      setError(message);
      toastError(message);
    } finally {
      setSaving(false);
    }
  }

  const iconPreview = draft.metadata.icon ? ICON_OPTIONS.find((option) => option.value === draft.metadata.icon)?.label : null;

  return (
    <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="admin-modal admin-item-modal" role="dialog" aria-modal="true" aria-labelledby="admin-item-modal-title">
        <div className="admin-modal-head">
          <div>
            <p className="admin-eyebrow">{PAGE_LABELS[pageSlug as PageSlug]} · {SECTION_LABELS[section] ?? section}</p>
            <h2 id="admin-item-modal-title">{item ? 'Edit item' : 'Add new item'}</h2>
          </div>
          <button type="button" className="admin-icon-btn" onClick={onClose} aria-label="Close editor"><X size={19} /></button>
        </div>
        <form className="admin-modal-body admin-form" onSubmit={submit}>
          <label className="admin-field admin-field-wide">
            <span className="admin-field-label">{config.titleLabel ?? 'Title'}</span>
            <input
              type="text"
              value={draft.title}
              onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
              placeholder={config.titlePlaceholder}
              required
              autoFocus
            />
          </label>
          <label className="admin-field admin-field-wide">
            <span className="admin-field-label">{config.bodyLabel ?? 'Description'}</span>
            <textarea
              rows={4}
              value={draft.body}
              onChange={(event) => setDraft((current) => ({ ...current, body: event.target.value }))}
              placeholder={config.bodyPlaceholder}
            />
          </label>
          {config.mediaLabel && (
            <div className="admin-field-wide">
              <ImageUploadField
                label={config.mediaLabel}
                value={draft.media_url}
                helper={config.mediaHelper}
                onChange={(value) => setDraft((current) => ({ ...current, media_url: value, media_file_id: '' }))}
                onUploaded={(asset) => setDraft((current) => ({ ...current, media_url: asset.url, media_file_id: asset.fileId }))}
              />
            </div>
          )}
          {config.meta.length > 0 && (
            <div className="admin-form-grid admin-form-wide">
              {config.meta.map((field) => {
                if (field.type === 'select') {
                  return (
                    <label key={field.key} className={`admin-field${field.wide ? ' admin-field-wide' : ''}`}>
                      <span className="admin-field-label">{field.label}</span>
                      <select
                        value={String(draft.metadata[field.key] ?? '')}
                        onChange={(event) => setDraft((current) => ({ ...current, metadata: { ...current.metadata, [field.key]: event.target.value } }))}
                      >
                        {field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                      </select>
                      {field.key === 'icon' && iconPreview && <small className="admin-field-hint">Selected: {iconPreview}</small>}
                    </label>
                  );
                }
                if (field.type === 'textarea') {
                  return (
                    <label key={field.key} className="admin-field admin-field-wide">
                      <span className="admin-field-label">{field.label}</span>
                      <textarea
                        rows={3}
                        value={String(draft.metadata[field.key] ?? '')}
                        placeholder={field.placeholder}
                        onChange={(event) => setDraft((current) => ({ ...current, metadata: { ...current.metadata, [field.key]: event.target.value } }))}
                      />
                      {field.helper && <small className="admin-field-hint">{field.helper}</small>}
                    </label>
                  );
                }
                if (field.type === 'checkbox') {
                  return (
                    <label key={field.key} className="admin-check">
                      <input
                        type="checkbox"
                        checked={Boolean(draft.metadata[field.key])}
                        onChange={(event) => setDraft((current) => ({ ...current, metadata: { ...current.metadata, [field.key]: event.target.checked } }))}
                      />
                      <span>{field.label}</span>
                    </label>
                  );
                }
                return (
                  <label key={field.key} className={`admin-field${field.wide ? ' admin-field-wide' : ''}`}>
                    <span className="admin-field-label">{field.label}</span>
                    <input
                      type="text"
                      value={String(draft.metadata[field.key] ?? '')}
                      placeholder={field.placeholder}
                      onChange={(event) => setDraft((current) => ({ ...current, metadata: { ...current.metadata, [field.key]: event.target.value } }))}
                    />
                    {field.helper && <small className="admin-field-hint">{field.helper}</small>}
                  </label>
                );
              })}
            </div>
          )}
          <div className="admin-form-grid admin-form-wide">
            <label className="admin-field">
              <span className="admin-field-label">Sort order</span>
              <input
                type="number"
                value={draft.sort_order}
                disabled={!item}
                onChange={(event) => setDraft((current) => ({ ...current, sort_order: Number.parseInt(event.target.value, 10) || 0 }))}
              />
              {!item && <small className="admin-field-hint">New items are placed at the end of the section.</small>}
            </label>
            <label className="admin-check admin-check-inline">
              <input
                type="checkbox"
                checked={draft.is_visible}
                onChange={(event) => setDraft((current) => ({ ...current, is_visible: event.target.checked }))}
              />
              <span>Visible on the public website</span>
            </label>
          </div>
          {error && <p className="admin-form-error" role="alert"><AlertCircle size={15} />{error}</p>}
          <div className="admin-modal-actions">
            <button type="button" className="admin-btn admin-btn-outline" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
              {saving ? <Loader2 size={16} className="admin-spin" /> : <Save size={16} />}
              {saving ? 'Saving…' : item ? 'Save changes' : 'Add item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ContentManagerWorkspace({ slug }: { slug: PageSlug }) {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const confirm = useConfirm();

  const [items, setItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [savingPage, setSavingPage] = useState(false);
  const [pageError, setPageError] = useState('');
  const [contentState, setContentState] = useState<Record<string, PageContentValue>>(() => ({ ...DEFAULT_PAGE_CONTENT[slug] }));
  const [meta, setMeta] = useState({
    title: PAGE_LABELS[slug],
    seo_title: '',
    seo_description: '',
    seo_canonical: '',
    seo_og_image: '',
    seo_noindex: false,
    is_published: true,
  });
  const [editor, setEditor] = useState<{ section: string; item?: ContentItem } | null>(null);
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [ordering, setOrdering] = useState(false);
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dragOverItemId, setDragOverItemId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const response = await fetch('/api/admin/content', { cache: 'no-store' });
      const result = await response.json() as { pages?: PageRecord[]; items?: ContentItem[]; error?: string };
      if (!response.ok) {
        setLoadError(result.error || 'Content could not be loaded.');
        return;
      }
      const loadedPages = result.pages ?? [];
      setItems(result.items ?? []);
      const loadedPage = loadedPages.find((entry) => entry.slug === slug);
      if (loadedPage) {
        setContentState(getPageContent(slug, loadedPage.content));
        setMeta({
          title: loadedPage.title,
          seo_title: loadedPage.seo_title ?? '',
          seo_description: loadedPage.seo_description ?? '',
          seo_canonical: loadedPage.seo_canonical ?? '',
          seo_og_image: loadedPage.seo_og_image ?? '',
          seo_noindex: Boolean(loadedPage.seo_noindex),
          is_published: loadedPage.is_published,
        });
        setPageError('');
      }
    } catch {
      setLoadError('Content could not be loaded. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const sectionItems = useMemo(() => items.filter((item) => item.page_slug === slug), [items, slug]);
  const fieldKeys = useMemo(() => Object.keys(DEFAULT_PAGE_CONTENT[slug] ?? {}), [slug]);
  const sections = PAGE_SECTIONS[slug];

  function selectPage(next: PageSlug) {
    router.push(`/admin/content?page=${next}`, { scroll: false });
  }

  async function savePage(event: FormEvent) {
    event.preventDefault();
    setPageError('');
    if (!meta.title.trim()) {
      setPageError('Page title is required.');
      return;
    }
    setSavingPage(true);
    try {
      const response = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'page',
          slug,
          title: meta.title,
          content: contentState,
          seo_title: meta.seo_title || null,
          seo_description: meta.seo_description || null,
          seo_canonical: meta.seo_canonical || null,
          seo_og_image: meta.seo_og_image || null,
          seo_noindex: meta.seo_noindex,
          is_published: meta.is_published,
        }),
      });
      const result = await response.json() as { data?: PageRecord; error?: string };
      if (!response.ok || !result.data) {
        const message = result.error || 'Page could not be saved.';
        setPageError(message);
        toastError(message);
        return;
      }
      success(`${PAGE_LABELS[slug]} settings saved.`);
      router.refresh();
    } catch {
      setPageError('Page could not be saved. Check your connection and try again.');
      toastError('Page could not be saved. Check your connection and try again.');
    } finally {
      setSavingPage(false);
    }
  }

  function handleItemSaved(saved: ContentItem, created: boolean) {
    setItems((current) => {
      const next = created
        ? [...current, saved]
        : current.map((item) => (item.id === saved.id ? saved : item));
      return next.sort((a, b) => a.sort_order - b.sort_order);
    });
    setEditor(null);
    router.refresh();
  }

  async function toggleVisibility(item: ContentItem) {
    setBusyIds((current) => new Set(current).add(item.id));
    try {
      const response = await fetch(`/api/admin/content/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_visible: !item.is_visible }),
      });
      const result = await response.json() as { data?: ContentItem; error?: string };
      if (!response.ok || !result.data) {
        toastError(result.error || 'Visibility could not be updated.');
        return;
      }
      setItems((current) => current.map((entry) => (entry.id === item.id ? result.data as ContentItem : entry)));
      success(result.data.is_visible ? 'Item is now visible.' : 'Item hidden from the website.');
      router.refresh();
    } catch {
      toastError('Visibility could not be updated.');
    } finally {
      setBusyIds((current) => { const next = new Set(current); next.delete(item.id); return next; });
    }
  }

  async function deleteItem(item: ContentItem) {
    const confirmed = await confirm({
      title: 'Delete content item?',
      message: `“${item.title}” will be permanently removed from the website${item.media_file_id ? '. If the uploaded media is not used elsewhere, it will also be deleted from ImageKit.' : '.'}`,
      confirmLabel: 'Delete item',
      tone: 'danger',
    });
    if (!confirmed) return;
    setBusyIds((current) => new Set(current).add(item.id));
    try {
      const response = await fetch(`/api/admin/content/${item.id}?deleteMedia=1`, { method: 'DELETE' });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        toastError(result.error || 'Item could not be deleted.');
        return;
      }
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      success('Content item deleted.');
      router.refresh();
    } catch {
      toastError('Item could not be deleted.');
    } finally {
      setBusyIds((current) => { const next = new Set(current); next.delete(item.id); return next; });
    }
  }

  async function moveItem(section: string, item: ContentItem, direction: -1 | 1) {
    const sorted = sectionItems
      .filter((entry) => entry.section === section)
      .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));
    const index = sorted.findIndex((entry) => entry.id === item.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= sorted.length) return;
    const reordered = [...sorted];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    const updates = reordered.map((entry, position) => ({ id: entry.id, sort_order: position + 1 }));
    setOrdering(true);
    try {
      const response = await fetch('/api/admin/content', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: updates }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        toastError(result.error || 'Order could not be updated.');
        return;
      }
      setItems((current) => current.map((entry) => {
        const found = updates.find((update) => update.id === entry.id);
        return found ? { ...entry, sort_order: found.sort_order } : entry;
      }));
      success('Content order updated.');
      router.refresh();
    } catch {
      toastError('Order could not be updated.');
    } finally {
      setOrdering(false);
    }
  }

  async function dropItem(section: string, targetItem: ContentItem) {
    if (!draggedItemId || draggedItemId === targetItem.id) return;
    const sorted = sectionItems
      .filter((entry) => entry.section === section)
      .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));
    const from = sorted.findIndex((entry) => entry.id === draggedItemId);
    const to = sorted.findIndex((entry) => entry.id === targetItem.id);
    if (from < 0 || to < 0) return;
    const reordered = [...sorted];
    const [moved] = reordered.splice(from, 1);
    reordered.splice(to, 0, moved);
    const updates = reordered.map((entry, position) => ({ id: entry.id, sort_order: position + 1 }));
    setDraggedItemId(null);
    setDragOverItemId(null);
    setOrdering(true);
    try {
      const response = await fetch('/api/admin/content', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: updates }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        toastError(result.error || 'Order could not be updated.');
        return;
      }
      setItems((current) => current.map((entry) => {
        const found = updates.find((update) => update.id === entry.id);
        return found ? { ...entry, sort_order: found.sort_order } : entry;
      }));
      success('Content order updated.');
      router.refresh();
    } catch {
      toastError('Order could not be updated.');
    } finally {
      setOrdering(false);
    }
  }

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-loading-card"><Loader2 className="admin-spin" size={22} /><span>Loading website content…</span></div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="admin-page">
        <div className="admin-error-card">
          <AlertCircle size={24} />
          <h2>Unable to load content</h2>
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
          <p className="admin-eyebrow">Website pages</p>
          <h2>Manage every public section</h2>
          <p>Edit page copy, SEO, section items, media and visibility for each page of the academy website.</p>
        </div>
        <Link className="admin-btn admin-btn-outline" href={slug === 'home' ? '/' : `/${slug}`} target="_blank" rel="noreferrer">
          <ExternalLink size={15} />Preview page
        </Link>
      </div>

      <nav className="admin-page-tabs" aria-label="Website pages">
        {(PAGE_SLUGS as readonly PageSlug[]).map((entry) => (
          <button
            key={entry}
            type="button"
            className={`admin-page-tab${entry === slug ? ' is-active' : ''}`}
            onClick={() => selectPage(entry)}
            aria-current={entry === slug ? 'page' : undefined}
          >
            {PAGE_LABELS[entry]}
            <span>{items.filter((item) => item.page_slug === entry).length}</span>
          </button>
        ))}
      </nav>

      <section className="admin-card">
        <div className="admin-card-head">
          <div>
            <p className="admin-eyebrow">{PAGE_LABELS[slug]} page</p>
            <h2>Page copy & SEO</h2>
            <p className="admin-card-sub">{PAGE_DESCRIPTIONS[slug]}</p>
          </div>
          <span className={`admin-publish-badge${meta.is_published ? ' is-live' : ''}`}>{meta.is_published ? 'Published' : 'Draft'}</span>
        </div>

        <form onSubmit={savePage} className="admin-form">
          <div className="admin-subsection">
            <h3>Search engine settings</h3>
            <div className="admin-form-grid">
              <label className="admin-field">
                <span className="admin-field-label">Page title *</span>
                <input type="text" value={meta.title} onChange={(event) => setMeta((current) => ({ ...current, title: event.target.value }))} required />
                <small className="admin-field-hint">Internal label shown in the admin workspace and browser tab fallback.</small>
              </label>
              <label className="admin-field">
                <span className="admin-field-label">SEO title</span>
                <input type="text" value={meta.seo_title} maxLength={160} onChange={(event) => setMeta((current) => ({ ...current, seo_title: event.target.value }))} placeholder="Up to 60 characters recommended" />
                <small className="admin-field-hint">{meta.seo_title.length}/160 characters</small>
              </label>
              <label className="admin-field admin-field-wide">
                <span className="admin-field-label">Meta description</span>
                <textarea rows={2} value={meta.seo_description} maxLength={320} onChange={(event) => setMeta((current) => ({ ...current, seo_description: event.target.value }))} placeholder="A clear summary for search results" />
                <small className="admin-field-hint">{meta.seo_description.length}/320 characters</small>
              </label>
              <label className="admin-field">
                <span className="admin-field-label">Canonical URL (optional)</span>
                <input type="url" value={meta.seo_canonical} onChange={(event) => setMeta((current) => ({ ...current, seo_canonical: event.target.value }))} placeholder="https://www.jamiasuffa.com/..." />
              </label>
              <div className="admin-field">
                <ImageUploadField
                  label="Social share image (Open Graph)"
                  value={meta.seo_og_image}
                  onChange={(value) => setMeta((current) => ({ ...current, seo_og_image: value }))}
                  helper="Recommended 1200×630. Leave empty to use the Website Settings default."
                />
              </div>
            </div>
            <div className="admin-toggle-row">
              <label className="admin-check">
                <input type="checkbox" checked={meta.is_published} onChange={(event) => setMeta((current) => ({ ...current, is_published: event.target.checked }))} />
                <span>Publish this page on the website</span>
              </label>
              <label className="admin-check">
                <input type="checkbox" checked={meta.seo_noindex} onChange={(event) => setMeta((current) => ({ ...current, seo_noindex: event.target.checked }))} />
                <span>Hide this page from search engines (noindex)</span>
              </label>
            </div>
          </div>

          <div className="admin-subsection">
            <h3>Page content</h3>
            <div className="admin-form-grid">
              {fieldKeys.map((key) => {
                const value = contentState[key] ?? DEFAULT_PAGE_CONTENT[slug][key];
                if (typeof value === 'boolean') {
                  return (
                    <label key={key} className="admin-check admin-field-wide">
                      <input
                        type="checkbox"
                        checked={contentBool(contentState, key, value)}
                        onChange={(event) => setContentState((current) => ({ ...current, [key]: event.target.checked }))}
                      />
                      <span>{fieldLabel(key)}</span>
                    </label>
                  );
                }
                if (isImageField(key)) {
                  return (
                    <div key={key} className="admin-field-wide">
                      <ImageUploadField
                        label={fieldLabel(key)}
                        value={contentText(contentState, key, String(value ?? ''))}
                        onChange={(next) => setContentState((current) => ({ ...current, [key]: next }))}
                      />
                    </div>
                  );
                }
                if (isTextareaField(key)) {
                  const rows = key === 'islamic_points' ? 4 : key === 'vision' || key === 'mission' || key.includes('intro') ? 3 : 4;
                  return (
                    <label key={key} className="admin-field admin-field-wide">
                      <span className="admin-field-label">{fieldLabel(key)}</span>
                      <textarea
                        rows={rows}
                        value={String(contentState[key] ?? '')}
                        onChange={(event) => setContentState((current) => ({ ...current, [key]: event.target.value }))}
                      />
                      {key === 'islamic_points' && <small className="admin-field-hint">Enter one highlight per line.</small>}
                    </label>
                  );
                }
                return (
                  <label key={key} className="admin-field">
                    <span className="admin-field-label">{fieldLabel(key)}</span>
                    <input
                      type="text"
                      value={String(contentState[key] ?? '')}
                      onChange={(event) => setContentState((current) => ({ ...current, [key]: event.target.value }))}
                    />
                  </label>
                );
              })}
            </div>
          </div>

          {pageError && <p className="admin-form-error" role="alert"><AlertCircle size={15} />{pageError}</p>}
          <div className="admin-form-actions">
            <button type="submit" className="admin-btn admin-btn-primary" disabled={savingPage}>
              {savingPage ? <Loader2 size={16} className="admin-spin" /> : <Save size={16} />}
              {savingPage ? 'Saving…' : `Save ${PAGE_LABELS[slug]} page`}
            </button>
          </div>
        </form>
      </section>

      {sections.length === 0 ? (
        <section className="admin-card admin-empty-card">
          <div className="admin-empty">
            <FileText size={24} />
            <p>{PAGE_LABELS[slug]} uses the page copy above, plus the shared contact details and layout settings from Website Settings.</p>
            <Link className="admin-btn admin-btn-outline" href="/admin/settings">Open Website Settings</Link>
          </div>
        </section>
      ) : (
        <div className="admin-sections-stack">
          {sections.map((section) => {
            const config = SECTION_CONFIGS[section] ?? FALLBACK_SECTION_CONFIG;
            const list = sectionItems
              .filter((item) => item.section === section)
              .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));
            return (
              <section className="admin-card" key={section}>
                <div className="admin-card-head">
                  <div>
                    <p className="admin-eyebrow">{PAGE_LABELS[slug]} · Section</p>
                    <h2>{SECTION_LABELS[section] ?? section}</h2>
                    <p className="admin-card-sub">{config.description}</p>
                  </div>
                  <button type="button" className="admin-btn admin-btn-primary" onClick={() => setEditor({ section })}>
                    <Plus size={16} />Add item
                  </button>
                </div>
                {list.length === 0 ? (
                  <div className="admin-empty admin-empty-compact">
                    <FileText size={22} />
                    <p>No items in this section yet. Add your first item to show it on the website.</p>
                    <button type="button" className="admin-btn admin-btn-outline" onClick={() => setEditor({ section })}><Plus size={15} />Add item</button>
                  </div>
                ) : (
                  <ul className="admin-item-list">
                    {list.map((item, index) => {
                      const isBusy = busyIds.has(item.id);
                      const isVideo = item.media_url ? /\.(mp4|webm)(\?|$)/i.test(item.media_url) || metaString(item, 'media_type') === 'video' : false;
                      const metaBits = (SECTION_CONFIGS[section]?.meta ?? [])
                        .filter((field) => field.type !== 'checkbox' && metaString(item, field.key))
                        .slice(0, 3)
                        .map((field) => `${field.label}: ${metaString(item, field.key)}`);
                      return (
                        <li
                          className={`admin-item${item.is_visible ? '' : ' is-hidden'}${dragOverItemId === item.id ? ' is-drag-target' : ''}`}
                          key={item.id}
                          draggable={!ordering}
                          onDragStart={() => setDraggedItemId(item.id)}
                          onDragOver={(event) => { event.preventDefault(); setDragOverItemId(item.id); }}
                          onDrop={(event) => { event.preventDefault(); void dropItem(section, item); }}
                          onDragEnd={() => { setDraggedItemId(null); setDragOverItemId(null); }}
                        >
                          <div className="admin-item-main">
                            <div className="admin-item-thumb">
                              {item.media_url ? (
                                isVideo ? <video src={item.media_url} muted playsInline preload="metadata" /> : <img src={item.media_url} alt="" loading="lazy" />
                              ) : (
                                <ImageIcon size={19} />
                              )}
                            </div>
                            <div className="admin-item-copy">
                              <div className="admin-item-badges">
                                <span className="admin-order-badge">#{index + 1}</span>
                                {!item.is_visible && <span className="admin-hidden-badge"><EyeOff size={11} />Hidden</span>}
                                {item.media_url && !isVideo && <span className="admin-kind-pill is-neutral"><ImageIcon size={11} />Image</span>}
                                {isVideo && <span className="admin-kind-pill is-neutral">Video</span>}
                              </div>
                              <h3>{item.title}</h3>
                              {item.body && <p>{item.body}</p>}
                              {metaBits.length > 0 && <small>{metaBits.join(' · ')}</small>}
                            </div>
                          </div>
                          <div className="admin-item-actions">
                            <button type="button" onClick={() => setEditor({ section, item })} disabled={isBusy}><Edit3 size={14} />Edit</button>
                            <button type="button" onClick={() => void toggleVisibility(item)} disabled={isBusy} aria-label={item.is_visible ? `Hide ${item.title}` : `Show ${item.title}`}>
                              {item.is_visible ? <><EyeOff size={14} />Hide</> : <><Eye size={14} />Show</>}
                            </button>
                            <button type="button" onClick={() => void moveItem(section, item, -1)} disabled={ordering || index === 0} aria-label="Move up"><ArrowUp size={14} /></button>
                            <button type="button" onClick={() => void moveItem(section, item, 1)} disabled={ordering || index === list.length - 1} aria-label="Move down"><ArrowDown size={14} /></button>
                            <button type="button" className="admin-action-danger" onClick={() => void deleteItem(item)} disabled={isBusy}><Trash2 size={14} />Delete</button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      {editor && (
        <ItemEditorModal
          key={editor.item?.id ?? `new-${editor.section}`}
          pageSlug={slug}
          section={editor.section}
          item={editor.item}
          onClose={() => setEditor(null)}
          onSaved={handleItemSaved}
        />
      )}
    </div>
  );
}

export default function ContentManager() {
  const searchParams = useSearchParams();
  const rawPage = searchParams.get('page');
  const slug = ((PAGE_SLUGS as readonly string[]).includes(rawPage ?? '') ? rawPage : 'home') as PageSlug;
  return <ContentManagerWorkspace key={slug} slug={slug} />;
}
