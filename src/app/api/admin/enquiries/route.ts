import { requireAdminApi } from '@/lib/admin-auth';
import { parseEnquiryFilters } from '@/lib/enquiry-filters';
import { jsonError, readBoolean, readStatus, readText } from '@/lib/validation';

const noStore = { 'Cache-Control': 'no-store' };

export async function GET(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401, headers: noStore });

  const url = new URL(request.url);
  const filters = parseEnquiryFilters(url);
  const page = Math.max(1, Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1);
  const pageSize = Math.min(50, Math.max(1, Number.parseInt(url.searchParams.get('pageSize') ?? '10', 10) || 10));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = context.supabase
    .from('enquiries')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false });
  if (filters.kind) query = query.eq('kind', filters.kind);
  if (filters.status) query = query.eq('status', filters.status);
  if (filters.unread) query = query.eq('is_read', false);
  if (filters.search) {
    const term = filters.search;
    query = query.or(`name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%,message.ilike.%${term}%,grade.ilike.%${term}%`);
  }
  const { data, error, count } = await query.range(from, to);

  if (error) return Response.json({ error: 'Enquiries could not be loaded.' }, { status: 500, headers: noStore });
  const total = count ?? 0;
  return Response.json(
    {
      data: data ?? [],
      total,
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
    const id = readText(body.id, 'Enquiry id', 60);
    const updates: Record<string, unknown> = { updated_by: context.user.id, updated_at: new Date().toISOString() };
    let changed = false;

    if ('status' in body) {
      updates.status = readStatus(body.status);
      changed = true;
    }
    if ('is_read' in body) {
      updates.is_read = readBoolean(body.is_read, 'Read state');
      changed = true;
    }
    if ('internal_notes' in body) {
      updates.internal_notes = readText(body.internal_notes, 'Internal notes', 6000, false) ?? '';
      changed = true;
    }
    if (!changed) throw new Error('No enquiry changes were provided.');

    const { data, error } = await context.supabase
      .from('enquiries')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) return jsonError(new Error('Enquiry could not be updated.'), 500);
    return Response.json({ data });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json() as Record<string, unknown>;
    const id = readText(body.id, 'Enquiry id', 60);
    const { data, error } = await context.supabase.from('enquiries').delete().eq('id', id).select('id');
    if (error) return jsonError(new Error('Enquiry could not be deleted.'), 500);
    if (!data || data.length === 0) return Response.json({ error: 'Enquiry was not found.' }, { status: 404 });
    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
