import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/admin-auth';
import { PAGE_SLUGS, PAGE_SECTIONS, type PageSlug } from '@/lib/site-content';
import { jsonError, readInteger, readRecord, readText } from '@/lib/validation';

function revalidatePublic(pageSlug: string) {
  revalidatePath('/');
  if (pageSlug !== 'home') revalidatePath(`/${pageSlug}`);
}

export async function GET() {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });

  const [{ data: pages, error: pagesError }, { data: items, error: itemsError }] = await Promise.all([
    context.supabase.from('site_pages').select('*').order('slug'),
    context.supabase
      .from('content_items')
      .select('*')
      .order('page_slug')
      .order('section')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
  ]);

  if (pagesError || itemsError) {
    return Response.json({ error: 'Content could not be loaded.' }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
  return Response.json({ pages: pages ?? [], items: items ?? [] }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json() as Record<string, unknown>;
    const type = body.type === 'item' ? 'item' : 'page';

    if (type === 'page') {
      const slug = readText(body.slug, 'Page slug', 30);
      if (!slug || !(PAGE_SLUGS as readonly string[]).includes(slug)) throw new Error('Invalid page slug.');
      const title = readText(body.title, 'Page title', 120);
      const content = body.content === undefined ? {} : readRecord(body.content, 'Page content');
      const now = new Date().toISOString();
      const { data, error } = await context.supabase
        .from('site_pages')
        .upsert(
          {
            slug,
            title,
            content,
            seo_title: readText(body.seo_title, 'SEO title', 160, false),
            seo_description: readText(body.seo_description, 'SEO description', 320, false),
            seo_canonical: readText(body.seo_canonical, 'Canonical URL', 1000, false),
            seo_og_image: readText(body.seo_og_image, 'Open Graph image', 1000, false),
            seo_noindex: body.seo_noindex === true,
            is_published: body.is_published !== false,
            updated_by: context.user.id,
            updated_at: now,
          },
          { onConflict: 'slug' },
        )
        .select()
        .single();

      if (error) return jsonError(new Error('Page could not be saved.'), 500);
      revalidatePublic(slug);
      return Response.json({ data }, { status: 201 });
    }

    const pageSlug = readText(body.page_slug, 'Page slug', 30);
    const section = readText(body.section, 'Section', 40);
    if (!pageSlug || !(PAGE_SLUGS as readonly string[]).includes(pageSlug)) throw new Error('Invalid page slug.');
    if (!section || !PAGE_SECTIONS[pageSlug as PageSlug].includes(section)) throw new Error('Invalid content item section for this page.');

    let sortOrder = 0;
    if (body.sort_order !== undefined && body.sort_order !== null) {
      sortOrder = readInteger(body.sort_order, 'Sort order');
    } else {
      const { data: last } = await context.supabase
        .from('content_items')
        .select('sort_order')
        .eq('page_slug', pageSlug)
        .eq('section', section)
        .order('sort_order', { ascending: false })
        .limit(1)
        .maybeSingle();
      sortOrder = (last?.sort_order ?? 0) + 1;
    }

    const { data, error } = await context.supabase
      .from('content_items')
      .insert({
        page_slug: pageSlug,
        section,
        title: readText(body.title, 'Title', 200),
        body: readText(body.body, 'Body', 6000, false) ?? '',
        media_url: readText(body.media_url, 'Media URL', 1000, false),
        media_file_id: readText(body.media_file_id, 'Media file ID', 300, false),
        metadata: body.metadata === undefined ? {} : readRecord(body.metadata, 'Metadata'),
        sort_order: sortOrder,
        is_visible: body.is_visible !== false,
        updated_by: context.user.id,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) return jsonError(new Error('Content item could not be saved.'), 500);
    revalidatePublic(pageSlug);
    return Response.json({ data }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json() as Record<string, unknown>;
    const updates = Array.isArray(body.items) ? body.items : null;
    if (!updates) throw new Error('Order updates are required.');
    const applied: string[] = [];
    for (const entry of updates) {
      const item = readRecord(entry, 'Order item');
      const id = readText(item.id, 'Item id', 60);
      const sortOrder = readInteger(item.sort_order, 'Sort order');
      const { error } = await context.supabase
        .from('content_items')
        .update({ sort_order: sortOrder, updated_at: new Date().toISOString(), updated_by: context.user.id })
        .eq('id', id);
      if (error) return jsonError(new Error('Content order could not be updated.'), 500);
      applied.push(id as string);
    }
    revalidatePath('/');
    revalidatePath('/donate');
    return Response.json({ ok: true, applied });
  } catch (error) {
    return jsonError(error);
  }
}
