import { requireAdminApi } from '@/lib/admin-auth';
import { jsonError, readText, safeSearchTerm } from '@/lib/validation';

const noStore = { 'Cache-Control': 'no-store' };

export async function GET(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401, headers: noStore });

  const url = new URL(request.url);
  const page = Math.max(1, Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1);
  const pageSize = Math.min(50, Math.max(1, Number.parseInt(url.searchParams.get('pageSize') ?? '15', 10) || 15));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const state = url.searchParams.get('state');
  const kind = url.searchParams.get('kind');
  const search = safeSearchTerm(url.searchParams.get('search') ?? '');
  let query = context.supabase.from('admin_notifications').select('*', { count: 'exact' });
  if (state === 'read' || state === 'unread') query = query.eq('is_read', state === 'read');
  if (kind === 'admission' || kind === 'contact' || kind === 'donation' || kind === 'fee_payment') query = query.eq('kind', kind);
  if (search) query = query.or(`title.ilike.%${search}%,message.ilike.%${search}%`);

  const [{ data, error, count }, { count: unreadCount }] = await Promise.all([
    query.order('created_at', { ascending: false }).range(from, to),
    context.supabase
      .from('admin_notifications')
      .select('*', { count: 'exact', head: true })
      .eq('is_read', false),
  ]);

  if (error) return Response.json({ error: 'Notifications could not be loaded.' }, { status: 500, headers: noStore });
  const total = count ?? 0;
  return Response.json(
    {
      data: data ?? [],
      total,
      unreadCount: unreadCount ?? 0,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
    { headers: noStore },
  );
}

export async function PATCH(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json() as Record<string, unknown>;

    if (body.mark_all_read === true) {
      const { data, error } = await context.supabase
        .from('admin_notifications')
        .update({ is_read: true })
        .eq('is_read', false)
        .select('id');
      if (error) return jsonError(new Error('Notifications could not be updated.'), 500);
      return Response.json({ ok: true, updated: data?.length ?? 0 });
    }

    const id = readText(body.id, 'Notification id', 60);
    const isRead = body.is_read !== false;
    const { data, error } = await context.supabase
      .from('admin_notifications')
      .update({ is_read: isRead })
      .eq('id', id)
      .select()
      .single();
    if (error) return jsonError(new Error('Notification could not be updated.'), 500);
    return Response.json({ data });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const url = new URL(request.url);
    let id = url.searchParams.get('id');
    if (!id) {
      const body = await request.json().catch(() => ({})) as Record<string, unknown>;
      id = typeof body.id === 'string' ? body.id : null;
    }
    if (!id) return Response.json({ error: 'Notification id is required.' }, { status: 400 });
    const { data, error } = await context.supabase.from('admin_notifications').delete().eq('id', id).select('id');
    if (error) return jsonError(new Error('Notification could not be deleted.'), 500);
    if (!data || data.length === 0) return Response.json({ error: 'Notification was not found.' }, { status: 404 });
    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
