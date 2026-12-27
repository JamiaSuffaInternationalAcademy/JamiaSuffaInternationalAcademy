import { requireAdminApi } from '@/lib/admin-auth';
import { csvCell } from '@/lib/csv';

export async function GET() {
  const context = await requireAdminApi();
  if (!context) return new Response('Unauthorized', { status: 401 });

  const { data, error } = await context.supabase
    .from('donations')
    .select('created_at,receipt_number,donor_name,donor_email,donor_mobile,category_slug,amount_paise,payment_method,payment_status,transaction_id')
    .order('created_at', { ascending: false })
    .limit(10000);
  if (error) return new Response('Export failed', { status: 500 });

  const headers = ['Date', 'Receipt Number', 'Donor', 'Email', 'Mobile', 'Category', 'Amount INR', 'Method', 'Status', 'Transaction ID'];
  const rows = (data ?? []).map((row) => [
    row.created_at,
    row.receipt_number ?? '',
    row.donor_name ?? 'Anonymous',
    row.donor_email,
    row.donor_mobile,
    row.category_slug,
    Number(row.amount_paise) / 100,
    row.payment_method,
    row.payment_status,
    row.transaction_id ?? '',
  ].map(csvCell).join(','));

  return new Response([headers.join(','), ...rows].join('\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="jamia-suffa-donations.csv"',
    },
  });
}
