import { connection } from 'next/server';
import { publicNoticeFields, startedFilter } from '@/lib/notices';
import { getPublicSupabaseClient } from '@/lib/supabase/server';

// Popups only: notices listed on the Notices page can also be read by visitors, so dates are checked here.
export async function GET() {
  // Always answer at request time; the build must not store a copy.
  await connection();
  try {
    const supabase = await getPublicSupabaseClient();
    const now = new Date().toISOString();
    const { data, error } = await supabase.from('site_notices').select(publicNoticeFields).eq('is_active', true).or(startedFilter(now)).or(`ends_at.is.null,ends_at.gt."${now}"`).order('created_at', { ascending: false }).limit(10);
    if (error) throw new Error(`${error.code}: ${error.message}`);
    return Response.json({ notices: data ?? [] }, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=30' } });
  } catch (error) {
    console.error('Unable to load notices:', error instanceof Error ? error.message : error);
    return Response.json({ notices: [] }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
}
