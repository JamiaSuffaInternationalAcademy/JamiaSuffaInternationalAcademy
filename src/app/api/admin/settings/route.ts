import { revalidatePath, revalidateTag } from 'next/cache';
import { requireAdminApi } from '@/lib/admin-auth';
import { mergeSettings } from '@/lib/site-content';
import { jsonError, readRecord } from '@/lib/validation';

export async function GET() {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await context.supabase.from('site_settings').select('data, updated_at').eq('id', 1).maybeSingle();
  if (error) return Response.json({ error: 'Settings could not be loaded.' }, { status: 500 });
  return Response.json({ data: mergeSettings(data?.data), updated_at: data?.updated_at ?? null }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PUT(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json() as Record<string, unknown>;
    const payload = body.data !== undefined ? readRecord(body.data, 'Settings') : readRecord(body, 'Settings');
    const settings = mergeSettings(payload);

    const { data, error } = await context.supabase
      .from('site_settings')
      .upsert(
        {
          id: 1,
          data: settings,
          updated_by: context.user.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' },
      )
      .select('data, updated_at')
      .single();

    if (error) return jsonError(new Error('Settings could not be saved.'), 500);

    revalidateTag('site-settings', { expire: 0 });
    revalidatePath('/', 'layout');
    revalidatePath('/');
    return Response.json({ data: mergeSettings(data.data), updated_at: data.updated_at });
  } catch (error) {
    return jsonError(error);
  }
}
