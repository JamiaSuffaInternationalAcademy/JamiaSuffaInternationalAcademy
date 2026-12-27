import { createHash } from 'node:crypto';
import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { requireAdminApi } from '@/lib/admin-auth';
import { deleteImageKitFile, listImageKitFiles, uploadImageKitFile } from '@/lib/imagekit';

const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm']);
const maxFileSize = 25 * 1024 * 1024;
const mediaExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.svg', '.mp4', '.webm']);

type MediaRow = {
  url: string;
  file_id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  metadata: Record<string, string>;
  uploaded_by: string | null;
  created_at?: string;
};

function mimeType(fileName: string) {
  const extension = path.extname(fileName).toLowerCase();
  const types: Record<string, string> = {
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
    '.gif': 'image/gif', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm',
  };
  return types[extension] ?? 'application/octet-stream';
}

function isMediaUrl(value: string) {
  try {
    const parsed = new URL(value, 'http://localhost');
    return mediaExtensions.has(path.extname(parsed.pathname).toLowerCase());
  } catch {
    return false;
  }
}

function collectMediaUrls(value: unknown, urls = new Set<string>()) {
  if (typeof value === 'string' && isMediaUrl(value)) urls.add(value);
  else if (Array.isArray(value)) value.forEach((entry) => collectMediaUrls(entry, urls));
  else if (value && typeof value === 'object') Object.values(value).forEach((entry) => collectMediaUrls(entry, urls));
  return urls;
}

async function publicMediaRows(): Promise<MediaRow[]> {
  const root = path.join(process.cwd(), 'public');
  const rows: MediaRow[] = [];
  async function visit(directory: string) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) await visit(fullPath);
      else if (mediaExtensions.has(path.extname(entry.name).toLowerCase())) {
        const relative = path.relative(root, fullPath).split(path.sep).join('/');
        const details = await stat(fullPath);
        rows.push({
          url: `/${relative}`,
          file_id: `public:${relative}`,
          file_name: entry.name,
          mime_type: mimeType(entry.name),
          size_bytes: details.size,
          metadata: { source: 'public' },
          uploaded_by: null,
          created_at: details.mtime.toISOString(),
        });
      }
    }
  }
  await visit(root);
  return rows;
}

async function synchronizeMedia(context: Awaited<ReturnType<typeof requireAdminApi>>, requestUrl: string) {
  if (!context) throw new Error('Unauthorized');
  const [{ data: pages }, { data: items }, { data: settings }, publicRows] = await Promise.all([
    context.supabase.from('site_pages').select('content, seo_og_image'),
    context.supabase.from('content_items').select('media_url, metadata'),
    context.supabase.from('site_settings').select('data').eq('id', 1).maybeSingle(),
    publicMediaRows(),
  ]);

  const rows = [...publicRows];
  const references = new Set<string>();
  pages?.forEach((page) => collectMediaUrls(page.content, references).add(page.seo_og_image ?? ''));
  items?.forEach((item) => {
    if (item.media_url) references.add(item.media_url);
    collectMediaUrls(item.metadata, references);
  });
  collectMediaUrls(settings?.data, references);
  const origin = new URL(requestUrl).origin;
  for (const url of references) {
    if (!url || rows.some((row) => row.url === url) || !isMediaUrl(url)) continue;
    const parsed = new URL(url, origin);
    const fileName = path.basename(parsed.pathname) || 'referenced-media';
    rows.push({
      url,
      file_id: `reference:${Buffer.from(url).toString('base64url').slice(0, 240)}`,
      file_name: fileName,
      mime_type: mimeType(fileName),
      size_bytes: 0,
      metadata: { source: 'website-reference' },
      uploaded_by: null,
    });
  }

  let imagekitRows: MediaRow[] = [];
  try {
    imagekitRows = (await listImageKitFiles()).map((file) => ({
      url: file.url,
      file_id: file.fileId,
      file_name: file.name,
      mime_type: mimeType(file.name),
      size_bytes: file.size ?? 0,
      metadata: { source: 'imagekit', fileType: file.fileType ?? '' },
      uploaded_by: null,
      created_at: file.createdAt,
    }));
    rows.push(...imagekitRows.filter((row) => !rows.some((existing) => existing.file_id === row.file_id || existing.url === row.url)));
  } catch (error) {
    console.error('Unable to synchronize ImageKit media:', error);
  }

  const { data: existing } = await context.supabase.from('media_assets').select('url, file_id');
  const existingUrls = new Set((existing ?? []).map((row) => row.url));
  const existingFileIds = new Set((existing ?? []).map((row) => row.file_id));
  const uniqueRows = [...new Map(rows
    .filter((row) => !existingUrls.has(row.url) && !existingFileIds.has(row.file_id))
    .map((row) => [row.url, row])).values()];
  for (const row of uniqueRows) {
    const { error } = await context.supabase.from('media_assets').insert(row);
    if (error && error.code !== '23505') {
      throw new Error(`Media metadata could not be synchronized (${error.message}).`);
    }
  }
}

export async function GET(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    await synchronizeMedia(context, request.url);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Media could not be synchronized.';
    return Response.json({ error: message }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
  const { data, error } = await context.supabase.from('media_assets').select('*').order('created_at', { ascending: false }).range(0, 9999);
  if (error) return Response.json({ error: 'Media could not be loaded.' }, { status: 500 });
  return Response.json({ data: data ?? [] }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return Response.json({ error: 'A media file is required.' }, { status: 400 });
    if (!allowedTypes.has(file.type)) return Response.json({ error: 'Unsupported media type.' }, { status: 415 });
    if (file.size > maxFileSize) return Response.json({ error: 'Media files must be 25 MB or smaller.' }, { status: 413 });
    const contentHash = createHash('sha256').update(Buffer.from(await file.arrayBuffer())).digest('hex');
    const { data: duplicate } = await context.supabase
      .from('media_assets')
      .select('*')
      .eq('metadata->>contentHash', contentHash)
      .maybeSingle();
    if (duplicate) return Response.json({ data: duplicate, duplicate: true }, { status: 200 });
    const uploaded = await uploadImageKitFile(file, file.name.replace(/[^a-zA-Z0-9._-]/g, '-'));
    const { data, error } = await context.supabase.from('media_assets').insert({ url: uploaded.url, file_id: uploaded.fileId, file_name: uploaded.name, mime_type: file.type, size_bytes: uploaded.size ?? file.size, metadata: { fileType: uploaded.fileType ?? file.type, source: 'imagekit', contentHash }, uploaded_by: context.user.id }).select().single();
    if (error) {
      await deleteImageKitFile(uploaded.fileId);
      return Response.json({ error: 'Media metadata could not be saved.' }, { status: 500 });
    }
    return Response.json({ data }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Media upload failed.';
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json() as { id?: string };
  if (!body.id) return Response.json({ error: 'Media id is required.' }, { status: 400 });
  const { data, error } = await context.supabase.from('media_assets').select('file_id').eq('id', body.id).single();
  if (error || !data) return Response.json({ error: 'Media was not found.' }, { status: 404 });
  const { data: asset } = await context.supabase.from('media_assets').select('url, metadata').eq('id', body.id).single();
  const metadata = asset?.metadata as { source?: string } | null;
  if (metadata?.source === 'public' || metadata?.source === 'website-reference') {
    return Response.json({ error: 'Website-referenced media cannot be deleted from the library.' }, { status: 409 });
  }
  const usageResults = await Promise.all([
    context.supabase.from('content_items').select('id', { count: 'exact', head: true }).eq('media_file_id', data.file_id),
    context.supabase.from('content_items').select('id', { count: 'exact', head: true }).eq('media_url', asset?.url ?? ''),
    context.supabase.from('donation_payment_config').select('id', { count: 'exact', head: true }).eq('qr_code_file_id', data.file_id),
    context.supabase.from('fee_payment_config').select('id', { count: 'exact', head: true }).eq('qr_code_file_id', data.file_id),
    context.supabase.from('donation_payment_config').select('id', { count: 'exact', head: true }).eq('qr_code_url', asset?.url ?? ''),
    context.supabase.from('fee_payment_config').select('id', { count: 'exact', head: true }).eq('qr_code_url', asset?.url ?? ''),
  ]);
  if (usageResults.some((result) => result.error)) return Response.json({ error: 'Media usage could not be checked.' }, { status: 500 });
  if (usageResults.some((result) => (result.count ?? 0) > 0)) return Response.json({ error: 'This media is in use and cannot be deleted.' }, { status: 409 });
  await deleteImageKitFile(data.file_id);
  const { error: deleteError } = await context.supabase.from('media_assets').delete().eq('id', body.id);
  if (deleteError) return Response.json({ error: 'Media metadata could not be deleted.' }, { status: 500 });
  return Response.json({ ok: true });
}
