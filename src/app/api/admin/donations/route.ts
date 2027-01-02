import { requireAdminApi } from '@/lib/admin-auth';
import { safeSearchTerm, readText, readUuid } from '@/lib/validation';

const noStore = { 'Cache-Control': 'no-store' };

export async function GET(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401, headers: noStore });
  const url = new URL(request.url);
  const page = Math.max(1, Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1);
  const pageSize = 20;
  const search = safeSearchTerm(url.searchParams.get('search') ?? '');
  const view = url.searchParams.get('view');
  const category = url.searchParams.get('category');
  let query = context.supabase.from('donations').select('*, donation_categories(name)', { count: 'exact' });
<<<<<<< HEAD
  if (status && ['pending','authorized','verified','failed','refunded','cancelled'].includes(status)) query = query.eq('payment_status', status);
  if (search) query = query.or(`donor_name.ilike.%${search}%,donor_email.ilike.%${search}%,transaction_id.ilike.%${search}%`);
  const { data, error, count } = await query.order('created_at', { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1);
  if (error) return Response.json({ error: 'Donations could not be loaded.' }, { status: 500 });
  const { data: totals, error: totalsError } = await context.supabase.rpc('donation_verified_totals').single();
  if (totalsError || !totals) return Response.json({ error: 'Donation totals could not be loaded.' }, { status: 500 });
=======
  // A pending donation can only be approved once the donor has submitted a UTR.
  if (view === 'review') query = query.eq('payment_status', 'pending').not('transaction_id', 'is', null);
  else if (view === 'awaiting') query = query.eq('payment_status', 'pending').is('transaction_id', null);
  else if (view === 'verified' || view === 'failed') query = query.eq('payment_status', view);
  if (category) query = query.eq('category_slug', category);
  if (search) query = query.or(`donor_name.ilike.%${search}%,donor_email.ilike.%${search}%,donor_mobile.ilike.%${search}%,transaction_id.ilike.%${search}%`);
  const countRows = () => context.supabase.from('donations').select('id', { count: 'exact', head: true });
  const [{ data, error, count }, { data: totals, error: totalsError }, review, awaiting, failed, all] = await Promise.all([
    query.order('created_at', { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1),
    context.supabase.rpc('donation_verified_totals').single(),
    countRows().eq('payment_status', 'pending').not('transaction_id', 'is', null),
    countRows().eq('payment_status', 'pending').is('transaction_id', null),
    countRows().eq('payment_status', 'failed'),
    countRows(),
  ]);
  if (error || totalsError || !totals || review.error || awaiting.error || failed.error || all.error) return Response.json({ error: 'Donations could not be loaded.' }, { status: 500, headers: noStore });
>>>>>>> 96be7452adef1bebec4dd88ef470ba985978158d
  const verifiedTotals = totals as { verified_count: number; verified_amount: number };
  const verifiedCount = Number(verifiedTotals.verified_count);
  return Response.json({
    data: data ?? [], total: count ?? 0, totalPages: Math.max(1, Math.ceil((count ?? 0) / pageSize)),
    stats: { verifiedCount, verifiedAmount: Number(verifiedTotals.verified_amount) },
    counts: { review: review.count ?? 0, awaiting: awaiting.count ?? 0, verified: verifiedCount, failed: failed.count ?? 0, all: all.count ?? 0 },
  }, { headers: noStore });
}

export async function PATCH(request: Request) {
  const context = await requireAdminApi(); if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await request.json() as Record<string, unknown>;
    const id = readUuid(body.id, 'Donation id');
    const status = readText(body.payment_status, 'Payment status', 20);
    if (status !== 'verified' && status !== 'failed') throw new Error('Invalid payment status.');
    const { data: current } = await context.supabase.from('donations').select('payment_status,transaction_id,payment_method').eq('id', id).maybeSingle();
    if (!current) throw new Error('Donation was not found.');
    if (current.payment_method === 'razorpay') throw new Error('Online payments are confirmed by Razorpay, not manual review.');
    if (status === 'verified' && !current.transaction_id) throw new Error('A transaction reference is required before approval.');
    const { data, error } = await context.supabase.from('donations').update({ payment_status: status, verified_by: status === 'verified' ? context.user.id : null, verified_at: status === 'verified' ? new Date().toISOString() : null }).eq('id', id).eq('payment_status', 'pending').select().single();
    if (error) throw new Error('Donation could not be updated.');
    return Response.json({ data });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : 'Donation could not be updated.' }, { status: 400 }); }
}
