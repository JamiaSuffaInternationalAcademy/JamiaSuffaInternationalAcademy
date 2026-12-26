import { NextResponse, type NextRequest } from 'next/server';
import { updateSupabaseSession } from '@/lib/supabase/proxy';

export async function proxy(request: NextRequest) {
  const response = await updateSupabaseSession(request);
  const pathname = request.nextUrl.pathname;
  const isAdminArea = pathname.startsWith('/admin');
  const isAdminApi = pathname.startsWith('/api/admin');
  const isLogin = pathname === '/admin/login';
  const isLoginApi = pathname === '/api/admin/login';
  const hasSession = Boolean(request.cookies.get('sb-access-token')?.value || request.cookies.getAll().some((cookie) => cookie.name.includes('auth-token')));

  if ((isAdminArea && !isLogin) || (isAdminApi && !isLoginApi)) {
    if (!hasSession) {
      if (isAdminApi) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }
  }

  return response;
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
