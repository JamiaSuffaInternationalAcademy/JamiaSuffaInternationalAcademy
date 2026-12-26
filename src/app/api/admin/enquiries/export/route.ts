import { requireAdminApi } from '@/lib/admin-auth';
import { parseEnquiryFilters } from '@/lib/enquiry-filters';

function csvCell(value: unknown) {
  const text = value === null || value === undefined ? '' : String(value);
  return `"${text.replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
}

export async function GET(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const filters = parseEnquiryFilters(new URL(request.url));
  let query = context.supabase
    .from('enquiries')
    .select('*')
    .order('created_at', { ascending: false });
  if (filters.kind) query = query.eq('kind', filters.kind);
  if (filters.status) query = query.eq('status', filters.status);
  if (filters.unread) query = query.eq('is_read', false);
  if (filters.search) {
    const term = filters.search;
    query = query.or(`name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%,message.ilike.%${term}%,grade.ilike.%${term}%`);
  }
  const { data, error } = await query.limit(5000);

  if (error) return Response.json({ error: 'Enquiries could not be exported.' }, { status: 500 });

  const header = ['ID', 'Kind', 'Status', 'Read', 'Name', 'Email', 'Phone', 'Grade', 'Message', 'Internal Notes', 'Created At', 'Updated At'];
  const rows = (data ?? []).map((row) =>
    [
      row.id,
      row.kind,
      row.status,
      row.is_read ? 'yes' : 'no',
      row.name,
      row.email,
      row.phone,
      row.grade ?? '',
      row.message,
      row.internal_notes ?? '',
      row.created_at,
      row.updated_at,
    ]
      .map(csvCell)
      .join(','),
  );

  const filename = `${filters.kind ?? 'all'}-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response(`\uFEFF${header.map(csvCell).join(',')}\n${rows.join('\n')}\n`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
