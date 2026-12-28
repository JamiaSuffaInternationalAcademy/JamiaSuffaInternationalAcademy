import { connection } from 'next/server';
import { publicNoticeFields } from '@/lib/notices';
import { getPublicSupabaseClient } from '@/lib/supabase/server';

// Row level security returns only notices that are switched on and within their dates.
export async function GET() {
  // Always answer at request time; the build must not store a copy.
  await connection();
  try {
    const supabase = await getPublicSupabaseClient();
    const { data, error } = await supabase.from('site_notices').select(publicNoticeFields).eq('is_active', true).order('created_at', { ascending: false }).limit(10);
    if (error) throw new Error(`${error.code}: ${error.message}`);
    return Response.json({ notices: data ?? [] }, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=30' } });
  } catch (error) {
    console.error('Unable to load notices:', error instanceof Error ? error.message : error);
    return Response.json({ notices: [] }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
}
