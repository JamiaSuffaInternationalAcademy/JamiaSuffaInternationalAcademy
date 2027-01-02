import type { Metadata } from 'next';
import { cacheLife, cacheTag } from 'next/cache';
import { publicNoticeFields, startedFilter, type ListedNotice } from '@/lib/notices';
import { getPublicSupabaseClient } from '@/lib/supabase/server';
import { DEFAULT_SETTINGS, mergeSettings, type SiteSettings } from '@/lib/site-content';

export type CmsPage = {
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

export type CmsItem = {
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
};

export async function getPublishedPage(slug: string): Promise<CmsPage | null> {
  try {
    const supabase = await getPublicSupabaseClient();
    const { data, error } = await supabase
      .from('site_pages')
      .select('slug, title, content, seo_title, seo_description, seo_canonical, seo_og_image, seo_noindex, is_published')
      .eq('slug', slug)
      .eq('is_published', true)
      .maybeSingle();

    if (error || !data) return null;
    return {
      ...(data as Omit<CmsPage, 'content'> & { content: Record<string, unknown> | null }),
      content: (data.content as Record<string, unknown> | null) ?? {},
      seo_noindex: Boolean((data as { seo_noindex?: boolean }).seo_noindex),
    };
  } catch (error) {
    console.error('Unable to load published page:', error);
    return null;
  }
}

/** Notices listed on the Notices page, newest first. Null means they could not be loaded. */
export async function getPublishedNotices(): Promise<ListedNotice[] | null> {
  try {
    const supabase = await getPublicSupabaseClient();
    const { data, error } = await supabase.from('site_notices').select(`${publicNoticeFields},starts_at,created_at`).eq('is_published', true).or(startedFilter(new Date().toISOString())).order('created_at', { ascending: false }).limit(200);
    if (error) throw new Error(`${error.code}: ${error.message}`);
    return data as unknown as ListedNotice[];
  } catch (error) {
    console.error('Unable to load the notices page:', error instanceof Error ? error.message : error);
    return null;
  }
}

export async function getSiteSettings(): Promise<SiteSettings> {
  'use cache';
  cacheLife('minutes');
  cacheTag('site-settings');

  try {
    const supabase = await getPublicSupabaseClient();
    const { data, error } = await supabase.from('site_settings').select('data').eq('id', 1).maybeSingle();
    if (error || !data) return mergeSettings(DEFAULT_SETTINGS);
    return mergeSettings(data.data);
  } catch (error) {
    console.error('Unable to load site settings:', error);
    return mergeSettings(DEFAULT_SETTINGS);
  }
}

export async function getPageMetadata(
  slug: string,
  fallback: { title: string; description: string },
  path?: string,
): Promise<Metadata> {
  const [page, settings] = await Promise.all([getPublishedPage(slug), getSiteSettings()]);
  const title = page?.seo_title || fallback.title;
  const description = page?.seo_description || fallback.description;
  const siteUrl = settings.seo.siteUrl.replace(/\/$/, '');
  const route = path ?? (slug === 'home' ? '' : `/${slug}`);
  const canonical = page?.seo_canonical || `${siteUrl}${route}`;
  const ogImage = page?.seo_og_image || settings.seo.defaultOgImage || '/hero-campus-students.webp';
  const indexingAllowed = settings.seo.allowIndexing && !page?.seo_noindex;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: settings.academyName,
      type: 'website',
      images: [{ url: ogImage, alt: settings.academyName }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
    robots: indexingAllowed ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export async function getPublishedItems(pageSlug: string, section?: string): Promise<CmsItem[]> {
  try {
    const supabase = await getPublicSupabaseClient();
    let query = supabase
      .from('content_items')
      .select('*')
      .eq('page_slug', pageSlug)
      .eq('is_visible', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    if (section) query = query.eq('section', section);
    const { data, error } = await query;
    if (error) return [];
    return (data ?? []) as CmsItem[];
  } catch (error) {
    console.error('Unable to load content items:', error);
    return [];
  }
}

export function groupItemsBySection(items: CmsItem[]) {
  const groups: Record<string, CmsItem[]> = {};
  for (const item of items) {
    (groups[item.section] ??= []).push(item);
  }
  return groups;
}
