import { redirect } from 'next/navigation';
import { getSupabaseServerClient } from '@/lib/supabase/server';

export async function getAdminContext() {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { supabase, user: null, profile: null };

  const { data: profile, error } = await supabase
    .from('admin_profiles')
    .select('id, role, display_name')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    console.error('Unable to read admin profile:', { code: error.code, message: error.message });
    throw new Error('Unable to check admin access. Verify the database permissions and migration.');
  }

  if (!profile || !['admin', 'editor'].includes(profile.role)) return { supabase, user, profile: null };

  return { supabase, user, profile };
}

export async function requireAdmin() {
  const context = await getAdminContext();
  if (!context.user) redirect('/admin/login?error=session');
  if (!context.profile) redirect('/admin/login?error=not-approved');
  return context as typeof context & { user: NonNullable<typeof context.user>; profile: NonNullable<typeof context.profile> };
}

export async function requireAdminApi() {
  const context = await getAdminContext();
  if (!context.user || !context.profile) return null;
  return context as typeof context & { user: NonNullable<typeof context.user>; profile: NonNullable<typeof context.profile> };
}
