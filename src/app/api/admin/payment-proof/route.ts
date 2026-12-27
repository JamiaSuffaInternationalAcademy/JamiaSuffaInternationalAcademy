import { requireAdminApi } from '@/lib/admin-auth';
import { getSupabaseAdminClient } from '@/lib/supabase/server';
import { readUuid } from '@/lib/validation';

export async function GET(request: Request) {
  const context = await requireAdminApi();
  if (!context) return new Response('Unauthorized', { status: 401 });
  try {
    const url = new URL(request.url);
    const type = url.searchParams.get('type');
    const id = readUuid(url.searchParams.get('id'), 'Payment id');
    if (type !== 'fee' && type !== 'donation') return new Response('Not found', { status: 404 });
    const supabase = getSupabaseAdminClient();
    const { data: payment } = await context.supabase.from(type === 'fee' ? 'fee_payments' : 'donations').select('payment_proof_file_id').eq('id', id).maybeSingle();
    if (!payment?.payment_proof_file_id?.startsWith(`${type}/${id}/`)) return new Response('Not found', { status: 404 });
    const { data, error } = await supabase.storage.from('payment-proofs').download(payment.payment_proof_file_id);
    if (error || !data) return new Response('Not found', { status: 404 });
    return new Response(data, { headers: { 'Content-Type': data.type, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
