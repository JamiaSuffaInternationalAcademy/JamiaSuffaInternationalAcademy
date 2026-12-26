import { getSupabaseServerClient } from '@/lib/supabase/server';
import { jsonError, readEmail, readText } from '@/lib/validation';
import { checkRateLimit } from '@/lib/rate-limit';

const noStore = { 'Cache-Control': 'no-store' };

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
    const limit = checkRateLimit(`enquiry:${ip}`, 8, 10 * 60 * 1000);
    if (!limit.allowed) {
      return Response.json(
        { error: 'Too many enquiries from this address. Please try again later.' },
        { status: 429, headers: { ...noStore, 'Retry-After': String(limit.retryAfter) } },
      );
    }
    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > 12000) return Response.json({ error: 'The enquiry is too large.' }, { status: 413, headers: noStore });

    const body = await request.json() as Record<string, unknown>;
    const kind = body.kind === 'contact' ? 'contact' : 'admission';
    const name = readText(body.name, 'Name', 120);
    const email = readEmail(body.email);
    const phone = readText(body.phone, 'Phone number', 40);
    const grade = readText(body.grade, 'Grade', 80, false);
    const admissionOption = readText(body.admission_option, 'Admission option', 80, false);
    const submittedMessage = readText(body.message, 'Message', 3000);
    const message = admissionOption ? `Admission option: ${admissionOption}\n\n${submittedMessage}` : submittedMessage;

    const supabase = await getSupabaseServerClient();
    const { error } = await supabase.from('enquiries').insert({ kind, name, email, phone, grade, message, status: 'new' });
    if (error) return jsonError(new Error('The enquiry could not be saved.'), 500);
    return Response.json({ ok: true }, { status: 201, headers: noStore });
  } catch (error) {
    return jsonError(error);
  }
}
