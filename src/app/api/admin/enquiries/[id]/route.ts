import { requireAdminApi } from '@/lib/admin-auth';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const { data, error } = await context.supabase.from('enquiries').select('*').eq('id', id).maybeSingle();
  if (error) return Response.json({ error: 'Enquiry could not be loaded.' }, { status: 500 });
  if (!data) return Response.json({ error: 'Enquiry was not found.' }, { status: 404 });
  return Response.json({ data }, { headers: { 'Cache-Control': 'no-store' } });
}
