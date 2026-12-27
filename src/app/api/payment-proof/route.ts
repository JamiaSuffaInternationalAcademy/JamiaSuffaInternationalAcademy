import { randomUUID } from 'node:crypto';
import { checkRateLimit } from '@/lib/rate-limit';
import { getSupabaseAdminClient } from '@/lib/supabase/server';
import { readUuid } from '@/lib/validation';

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (!checkRateLimit(`payment-proof:${ip}`, 10, 60_000).allowed) return Response.json({ error: 'Too many uploads. Please try again later.' }, { status: 429 });
    const contentLength = Number(request.headers.get('content-length'));
    if (contentLength > 5 * 1024 * 1024 + 65_536) return Response.json({ error: 'Payment proof must be smaller than 5 MB.' }, { status: 413 });
    const form = await request.formData();
    const type = form.get('paymentType');
    const id = readUuid(form.get('paymentId'), 'Payment id');
    const requestId = readUuid(form.get('checkoutRequestId'), 'Checkout request');
    const file = form.get('file');
    if (type !== 'donation' && type !== 'fee') throw new Error('Invalid payment type.');
    if (!(file instanceof File) || file.size === 0 || file.size > 5 * 1024 * 1024) throw new Error('Choose an image smaller than 5 MB.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const png = bytes.length > 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte);
    const webp = bytes.length > 12 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
    const mime = jpeg ? 'image/jpeg' : png ? 'image/png' : webp ? 'image/webp' : null;
    if (!mime || mime !== file.type) throw new Error('Use a valid JPG, PNG or WebP image.');
    const table = type === 'donation' ? 'donations' : 'fee_payments';
    const supabase = getSupabaseAdminClient();
    const { data: payment } = await supabase.from(table).select('id').eq('id', id).eq('checkout_request_id', requestId).eq('payment_status', 'pending').maybeSingle();
    if (!payment) throw new Error('This payment is not available for proof upload.');
    const path = `${type}/${id}/${randomUUID()}`;
    const { error: uploadError } = await supabase.storage.from('payment-proofs').upload(path, bytes, { contentType: mime });
    if (uploadError) throw new Error('Payment proof upload failed.');
    const { data: updated, error } = await supabase.from(table).update({ payment_proof_file_id: path, payment_proof_url: null }).eq('id', id).eq('checkout_request_id', requestId).eq('payment_status', 'pending').select('id').maybeSingle();
    if (error || !updated) {
      await supabase.storage.from('payment-proofs').remove([path]);
      throw new Error('Payment proof could not be saved.');
    }
    return Response.json({ ok: true }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Payment proof could not be uploaded.' }, { status: 400 });
  }
}
