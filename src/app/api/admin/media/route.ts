import { requireAdminApi } from '@/lib/admin-auth';
import { deleteImageKitFile, uploadImageKitFile } from '@/lib/imagekit';

const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm']);
const maxFileSize = 25 * 1024 * 1024;

export async function GET() {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const { data, error } = await context.supabase.from('media_assets').select('*').order('created_at', { ascending: false });
  if (error) return Response.json({ error: 'Media could not be loaded.' }, { status: 500 });
  return Response.json({ data: data ?? [] });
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
    const uploaded = await uploadImageKitFile(file, file.name.replace(/[^a-zA-Z0-9._-]/g, '-'));
    const { data, error } = await context.supabase.from('media_assets').insert({ url: uploaded.url, file_id: uploaded.fileId, file_name: uploaded.name, mime_type: file.type, size_bytes: uploaded.size ?? file.size, metadata: { fileType: uploaded.fileType ?? file.type }, uploaded_by: context.user.id }).select().single();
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
  await deleteImageKitFile(data.file_id);
  const { error: deleteError } = await context.supabase.from('media_assets').delete().eq('id', body.id);
  if (deleteError) return Response.json({ error: 'Media metadata could not be deleted.' }, { status: 500 });
  return Response.json({ ok: true });
}
