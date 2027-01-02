import { requireAdminApi } from '@/lib/admin-auth';
import { paymentConfigFields, validatePaymentConfig } from '@/lib/payment-config';
import { revalidatePath } from 'next/cache';
import { readBoolean, readText } from '@/lib/validation';
import { getSupabaseAdminClient } from '@/lib/supabase/server';
import { paymentSchemaError } from '@/lib/payments/schema-readiness';

export async function GET() {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const [{ data: payment, error: paymentError }, { data: categories, error: categoriesError }] = await Promise.all([
    context.supabase.from('donation_payment_config').select(`${paymentConfigFields},qr_code_file_id`).order('is_published', { ascending: false }).order('updated_at', { ascending: false }).limit(1).maybeSingle(),
    context.supabase.from('donation_categories').select('*').order('sort_order'),
  ]);
  if (paymentError || categoriesError) return Response.json({ error: 'Donation payment settings could not be loaded.' }, { status: 500 });
  return Response.json({ payment, categories });
}

export async function PATCH(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await request.json() as Record<string, unknown>;
    const textFields = ['account_holder_name', 'account_number', 'ifsc_code', 'bank_branch', 'bank_mmid', 'bank_account_type', 'qr_code_url', 'qr_code_file_id'];
    const booleanFields = ['is_published', 'razorpay_enabled'];
    const values = Object.fromEntries([
      ...textFields.filter((key) => key in body).map((key) => [key, body[key] === null ? null : readText(body[key], key, 1000, false)]),
      ...booleanFields.filter((key) => key in body).map((key) => [key, readBoolean(body[key], key)]),
    ]);
    if (values.razorpay_enabled === true) {
      if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET || !process.env.RAZORPAY_WEBHOOK_SECRET) throw new Error('Configure the Razorpay API and webhook secrets before enabling online donations.');
      const { error: migrationError } = await getSupabaseAdminClient().from('donations').select('razorpay_order_claimed_at').limit(0);
      if (migrationError) {
        console.error('Donation payment schema check failed:', { code: migrationError.code });
        throw new Error(paymentSchemaError(migrationError, 'donation'));
      }
    }
    const { data: current, error: currentError } = await context.supabase.from('donation_payment_config').select(`id,${paymentConfigFields},qr_code_file_id`).order('is_published', { ascending: false }).order('updated_at', { ascending: false }).limit(1).maybeSingle();
    if (currentError) throw new Error('Donation payment settings could not be loaded for verification.');
    validatePaymentConfig(values, current);
    const query = current
      ? context.supabase.from('donation_payment_config').update({ ...values, updated_by: context.user.id, updated_at: new Date().toISOString() }).eq('id', current.id)
      : context.supabase.from('donation_payment_config').insert({ ...values, updated_by: context.user.id });
    const { data, error } = await query.select().single();
    if (error) {
      console.error('Unable to save donation payment configuration:', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      throw new Error('Donation payment configuration could not be saved.');
    }
    revalidatePath('/donate');
    revalidatePath('/');
    return Response.json({ data });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : 'Configuration could not be saved.' }, { status: 400 }); }
}
