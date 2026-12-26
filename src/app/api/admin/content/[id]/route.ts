import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/admin-auth';
import { deleteImageKitFile } from '@/lib/imagekit';
import { jsonError, readBoolean, readInteger, readRecord, readText } from '@/lib/validation';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { id } = await params;
    const body = await request.json() as Record<string, unknown>;
    const updates: Record<string, unknown> = { updated_by: context.user.id, updated_at: new Date().toISOString() };

    if ('title' in body) updates.title = readText(body.title, 'Title', 200);
    if ('body' in body) updates.body = readText(body.body, 'Body', 6000, false) ?? '';
    if ('media_url' in body) updates.media_url = readText(body.media_url, 'Media URL', 1000, false);
    if ('media_file_id' in body) updates.media_file_id = readText(body.media_file_id, 'Media file ID', 300, false);
    if ('metadata' in body) updates.metadata = readRecord(body.metadata, 'Metadata');
    if ('is_visible' in body) updates.is_visible = readBoolean(body.is_visible, 'Visibility');
    if ('sort_order' in body) updates.sort_order = readInteger(body.sort_order, 'Sort order');

    const { data, error } = await context.supabase
      .from('content_items')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) return jsonError(new Error('Content item could not be updated.'), 500);

    revalidatePath('/');
    revalidatePath(`/${data.page_slug}`);
    return Response.json({ data });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { id } = await params;
    const deleteMedia = new URL(request.url).searchParams.get('deleteMedia') === '1';

    const { data: item, error: readError } = await context.supabase
      .from('content_items')
      .select('id, page_slug, media_file_id')
      .eq('id', id)
      .maybeSingle();
    if (readError) return jsonError(new Error('Content item could not be loaded.'), 500);
    if (!item) return Response.json({ error: 'Content item was not found.' }, { status: 404 });

    const { error } = await context.supabase.from('content_items').delete().eq('id', id);
    if (error) return jsonError(new Error('Content item could not be deleted.'), 500);

    let mediaDeleted = false;
    if (deleteMedia && item.media_file_id) {
      const { data: stillUsed } = await context.supabase
        .from('content_items')
        .select('id')
        .eq('media_file_id', item.media_file_id)
        .limit(1);
      if (!stillUsed || stillUsed.length === 0) {
        try {
          await deleteImageKitFile(item.media_file_id);
          await context.supabase.from('media_assets').delete().eq('file_id', item.media_file_id);
          mediaDeleted = true;
        } catch (mediaError) {
          console.error('Unable to delete ImageKit media:', mediaError);
        }
      }
    }

    revalidatePath('/');
    revalidatePath(`/${item.page_slug}`);
    return Response.json({ ok: true, mediaDeleted });
  } catch (error) {
    return jsonError(error);
  }
}
