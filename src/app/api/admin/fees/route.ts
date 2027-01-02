import { requireAdminApi } from '@/lib/admin-auth';
import { paymentConfigFields, validatePaymentConfig } from '@/lib/payment-config';
import { jsonError, readBoolean, readInteger, readText, readUuid, safeSearchTerm } from '@/lib/validation';
import { revalidatePath } from 'next/cache';
import { getSupabaseAdminClient } from '@/lib/supabase/server';
import { paymentSchemaError } from '@/lib/payments/schema-readiness';

const noStore = { 'Cache-Control': 'no-store' };
<<<<<<< HEAD
const statuses = ['pending', 'authorized', 'verified', 'failed', 'refunded', 'cancelled'];
=======
>>>>>>> 96be7452adef1bebec4dd88ef470ba985978158d
const feeTypes = ['monthly', 'admission', 'academic', 'other'];

export async function GET(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401, headers: noStore });
  const url = new URL(request.url);
  if (url.searchParams.get('settings') === '1') {
    const [{ data: config, error: configError }, { data: categories, error: categoriesError }] = await Promise.all([
      context.supabase.from('fee_payment_config').select(`${paymentConfigFields},qr_code_file_id`).order('is_published', { ascending: false }).order('updated_at', { ascending: false }).limit(1).maybeSingle(),
      context.supabase.from('fee_categories').select('*').order('sort_order'),
    ]);
    if (configError || categoriesError) return Response.json({ error: 'Fee payment settings could not be loaded.' }, { status: 500, headers: noStore });
    return Response.json({ config, categories: categories ?? [] }, { headers: noStore });
  }
  const page = Math.max(1, Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1);
  const pageSize = Math.min(50, Math.max(1, Number.parseInt(url.searchParams.get('pageSize') ?? '20', 10) || 20));
  const search = safeSearchTerm(url.searchParams.get('search') ?? '');
  const view = url.searchParams.get('view');
  const category = url.searchParams.get('category');
  let query = context.supabase.from('fee_payments').select('*, fee_categories(name)', { count: 'exact' });
  // A pending payment can only be approved once the parent has submitted a UTR.
  if (view === 'review') query = query.eq('payment_status', 'pending').not('transaction_id', 'is', null);
  else if (view === 'awaiting') query = query.eq('payment_status', 'pending').is('transaction_id', null);
  else if (view === 'verified' || view === 'failed') query = query.eq('payment_status', view);
  if (category) query = query.eq('fee_category_slug', category);
  if (search) query = query.or(`student_name.ilike.%${search}%,admission_number.ilike.%${search}%,guardian_name.ilike.%${search}%,guardian_email.ilike.%${search}%,guardian_mobile.ilike.%${search}%,transaction_id.ilike.%${search}%`);
  const countRows = () => context.supabase.from('fee_payments').select('id', { count: 'exact', head: true });
  const [{ data, error, count }, { data: totals, error: totalsError }, review, awaiting, failed, all] = await Promise.all([
    query.order('created_at', { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1),
    context.supabase.rpc('fee_verified_totals').single(),
    countRows().eq('payment_status', 'pending').not('transaction_id', 'is', null),
    countRows().eq('payment_status', 'pending').is('transaction_id', null),
    countRows().eq('payment_status', 'failed'),
    countRows(),
  ]);
  if (error || totalsError || !totals || review.error || awaiting.error || failed.error || all.error) return Response.json({ error: 'Fee payments could not be loaded.' }, { status: 500, headers: noStore });
  const verifiedTotals = totals as { verified_count: number; verified_amount: number };
  const verifiedCount = Number(verifiedTotals.verified_count);
  return Response.json({
    data: data ?? [], total: count ?? 0, totalPages: Math.max(1, Math.ceil((count ?? 0) / pageSize)),
    stats: { verifiedCount, verifiedAmount: Number(verifiedTotals.verified_amount) },
    counts: { review: review.count ?? 0, awaiting: awaiting.count ?? 0, verified: verifiedCount, failed: failed.count ?? 0, all: all.count ?? 0 },
  }, { headers: noStore });
}

export async function POST(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await request.json() as Record<string, unknown>;
    const slug = readText(body.slug, 'Category slug', 60);
    if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Category slug must use lowercase letters, numbers and hyphens.');
    const feeType = readText(body.fee_type, 'Fee type', 20);
    if (!feeTypes.includes(feeType ?? '')) throw new Error('Invalid fee type.');
    const { data, error } = await context.supabase.from('fee_categories').insert({ slug, name: readText(body.name, 'Category name', 120), description: readText(body.description, 'Description', 500, false) ?? '', fee_type: feeType, amount_paise: body.amount_paise === null || body.amount_paise === '' ? null : readInteger(body.amount_paise, 'Amount', 1, 10_000_000) * 100, is_amount_editable: body.is_amount_editable !== false, is_visible: body.is_visible !== false, sort_order: readInteger(body.sort_order ?? 0, 'Sort order', 0, 10000) });
    if (error) throw new Error('Fee category could not be created.');
    revalidatePath('/fee-payment');
    return Response.json({ data }, { status: 201 });
  } catch (error) { return jsonError(error); }
}

export async function PATCH(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await request.json() as Record<string, unknown>;
    const action = body.action === 'config' ? 'config' : body.action === 'category' ? 'category' : 'payment';
    if (action === 'config') {
      const allowed = ['account_holder_name', 'account_number', 'ifsc_code', 'bank_branch', 'bank_mmid', 'bank_account_type', 'qr_code_url', 'qr_code_file_id', 'is_published', 'razorpay_enabled'] as const;
      const values = Object.fromEntries(allowed.filter((key) => key in body).map((key) => [key, body[key] === null ? null : typeof body[key] === 'string' ? readText(body[key], key, 1000, false) : readBoolean(body[key], key)]));
      if (values.razorpay_enabled === true) {
        if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET || !process.env.RAZORPAY_WEBHOOK_SECRET) throw new Error('Configure the Razorpay API and webhook secrets first.');
        const admin = getSupabaseAdminClient();
        const [{ error: paymentError }, { error: assignmentError }] = await Promise.all([
          admin.from('fee_payments').select('razorpay_order_claimed_at,fee_assignment_id').limit(0),
          admin.from('fee_assignments').select('id').limit(0),
        ]);
        const schemaError = paymentError || assignmentError;
        if (schemaError) {
          console.error('Fee payment schema check failed:', { code: schemaError.code, check: paymentError ? 'fee_payments' : 'fee_assignments' });
          throw new Error(paymentSchemaError(schemaError, 'fee'));
        }
      }
      const { data: current, error: currentError } = await context.supabase.from('fee_payment_config').select(`id,${paymentConfigFields},qr_code_file_id`).order('is_published', { ascending: false }).order('updated_at', { ascending: false }).limit(1).maybeSingle();
      if (currentError) throw new Error('Fee payment settings could not be loaded for verification.');
      validatePaymentConfig(values, current);
      const query = current ? context.supabase.from('fee_payment_config').update({ ...values, updated_by: context.user.id, updated_at: new Date().toISOString() }).eq('id', current.id) : context.supabase.from('fee_payment_config').insert({ ...values, updated_by: context.user.id });
      const { data, error } = await query.select().single();
      if (error) throw new Error('Fee payment configuration could not be saved.');
      revalidatePath('/fee-payment');
      revalidatePath('/');
      return Response.json({ data });
    }
    if (action === 'category') {
      const slug = readText(body.slug, 'Category slug', 60);
      const updates = { name: readText(body.name, 'Category name', 120), description: readText(body.description, 'Description', 500, false) ?? '', fee_type: readText(body.fee_type, 'Fee type', 20), amount_paise: body.amount_paise === null || body.amount_paise === '' ? null : readInteger(body.amount_paise, 'Amount in paise', 1, 1_000_000_000), is_amount_editable: readBoolean(body.is_amount_editable, 'Amount editable'), is_visible: readBoolean(body.is_visible, 'Visible'), sort_order: readInteger(body.sort_order, 'Sort order', 0, 10000) };
      if (!feeTypes.includes(updates.fee_type ?? '')) throw new Error('Invalid fee type.');
      const { data, error } = await context.supabase.from('fee_categories').update(updates).eq('slug', slug).select().single();
      if (error) throw new Error('Fee category could not be updated.');
      revalidatePath('/fee-payment');
      return Response.json({ data });
    }
    const id = readUuid(body.id, 'Fee payment id');
    const status = readText(body.payment_status, 'Payment status', 20);
    if (status !== 'verified' && status !== 'failed') throw new Error('Invalid payment status.');
    const { data: current } = await context.supabase.from('fee_payments').select('payment_status,transaction_id,payment_method').eq('id', id).maybeSingle();
    if (!current) throw new Error('Fee payment was not found.');
    if (current.payment_method === 'razorpay') throw new Error('Online payments are confirmed by Razorpay, not manual review.');
    if (status === 'verified' && !current.transaction_id) throw new Error('A transaction reference is required before approval.');
    const { data, error } = await context.supabase.from('fee_payments').update({ payment_status: status, verified_by: status === 'verified' ? context.user.id : null, verified_at: status === 'verified' ? new Date().toISOString() : null }).eq('id', id).eq('payment_status', 'pending').select().single();
    if (error) throw new Error('Fee payment could not be updated.');
    return Response.json({ data });
  } catch (error) { return jsonError(error); }
}
