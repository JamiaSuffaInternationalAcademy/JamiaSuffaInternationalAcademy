import { requireAdminApi } from '@/lib/admin-auth';
import { readEmail, readInteger, readText, safeSearchTerm } from '@/lib/validation';

const noStore = { 'Cache-Control': 'no-store' };

export async function GET(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401, headers: noStore });
  const url = new URL(request.url);
  const page = Math.max(1, Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1);
  const search = safeSearchTerm(url.searchParams.get('search') ?? '');
  let query = context.supabase.from('fee_assignments').select('id,admission_number,guardian_email,fee_category_slug,billing_period,amount_paise,created_at', { count: 'exact' });
  if (search) query = query.ilike('admission_number', `%${search}%`);
  const { data, count, error } = await query.order('created_at', { ascending: false }).range((page - 1) * 20, page * 20 - 1);
  if (error) return Response.json({ error: 'Fee assignments could not be loaded. Check the database migration.' }, { status: 500, headers: noStore });
  return Response.json({ data: data ?? [], total: count ?? 0 }, { headers: noStore });
}

export async function POST(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401, headers: noStore });
  try {
    const body = await request.json() as Record<string, unknown>;
    const admission = readText(body.admission_number, 'Admission number', 60);
    const email = readEmail(body.guardian_email);
    const category = readText(body.fee_category_slug, 'Fee category', 60);
    const period = readText(body.billing_period, 'Billing period', 80);
    const amount = readInteger(body.amount_rupees, 'Amount in rupees', 100, 10_000_000);
    const { data, error } = await context.supabase.from('fee_assignments').insert({ admission_number: admission, guardian_email: email, fee_category_slug: category, billing_period: period, amount_paise: amount * 100, created_by: context.user.id }).select('id').single();
    if (error?.code === '23505') return Response.json({ error: 'An assignment already exists for this student, fee type and billing period.' }, { status: 409, headers: noStore });
    if (error?.code === '23503') return Response.json({ error: 'Choose an existing fee category.' }, { status: 400, headers: noStore });
    if (error || !data) return Response.json({ error: 'Fee assignment could not be saved.' }, { status: 500, headers: noStore });
    return Response.json({ id: data.id }, { status: 201, headers: noStore });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Fee assignment could not be saved.' }, { status: 400, headers: noStore });
  }
}
