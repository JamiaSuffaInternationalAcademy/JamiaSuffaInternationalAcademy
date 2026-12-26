import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { readEmail, readText } from '@/lib/validation';

const noStore = { 'Cache-Control': 'no-store' };

function getSupabaseEnvironment() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_Publishable_key ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Supabase authentication is not configured.');
  return { url, key };
}

export async function POST(request: NextRequest) {
  const forwardedFor = request.headers.get('x-forwarded-for');
  const ip = forwardedFor?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
  const limit = checkRateLimit(`admin-login:${ip}`, 8, 10 * 60 * 1000);
  if (!limit.allowed) return NextResponse.json({ error: 'Too many login attempts. Try again later.' }, { status: 429, headers: noStore });

  try {
    const body = await request.json() as { email?: unknown; password?: unknown };
    const email = readEmail(body.email);
    const password = readText(body.password, 'Password', 256);
    if (!password) throw new Error('Password is required.');

    const { url, key } = getSupabaseEnvironment();
    const response = NextResponse.json({ ok: true }, { headers: noStore });
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll() { return request.cookies.getAll(); },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      return NextResponse.json({ error: 'The email or password is incorrect.' }, { status: 401, headers: noStore });
    }

    const { data: profile, error: profileError } = await supabase
      .from('admin_profiles')
      .select('role')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profileError || !profile || !['admin', 'editor'].includes(profile.role)) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: 'This account is not approved for the admin dashboard.' },
        { status: 403, headers: noStore },
      );
    }

    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Login could not be completed.';
    return NextResponse.json({ error: message }, { status: 400, headers: noStore });
  }
}
