import { requireAdminApi } from '@/lib/admin-auth';
import { jsonError, readBoolean, readInteger, readText } from '@/lib/validation';
import { revalidatePath } from 'next/cache';

function suggestedAmounts(value: unknown) {
  if (!Array.isArray(value) || value.some((item) => !Number.isInteger(item) || item < 100 || item > 10_000_000)) throw new Error('Suggested amounts must be whole rupee values between 100 and 1,00,00,000.');
  return value as number[];
}

export async function PATCH(request: Request) {
  const context = await requireAdminApi();
  if (!context) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await request.json() as Record<string, unknown>;
    const slug = readText(body.slug, 'Category slug', 30);
    if (!['zakat', 'sadaqah', 'general', 'other'].includes(slug ?? '')) throw new Error('Invalid donation category.');
    const { data, error } = await context.supabase.from('donation_categories').update({ name: readText(body.name, 'Category name', 120), description: readText(body.description, 'Description', 500, false) ?? '', eligibility: readText(body.eligibility, 'Eligibility', 500, false), suggested_amounts: suggestedAmounts(body.suggested_amounts), is_visible: readBoolean(body.is_visible, 'Visible'), sort_order: readInteger(body.sort_order, 'Sort order', 0, 10000), updated_at: new Date().toISOString() }).eq('slug', slug).select().single();
    if (error) throw new Error('Donation category could not be updated.');
    revalidatePath('/donate');
    revalidatePath('/');
    return Response.json({ data });
  } catch (error) { return jsonError(error); }
}
