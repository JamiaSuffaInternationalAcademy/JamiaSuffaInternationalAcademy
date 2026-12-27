import { requireAdminApi } from '@/lib/admin-auth';
import { csvCell } from '@/lib/csv';

export async function GET() {
  const context = await requireAdminApi();
  if (!context) return new Response('Unauthorized', { status: 401 });
  const { data, error } = await context.supabase.from('fee_payments').select('created_at,receipt_number,student_name,admission_number,student_class,guardian_name,guardian_email,guardian_mobile,fee_category_slug,amount_paise,payment_method,payment_status,transaction_id').order('created_at', { ascending: false }).limit(10000);
  if (error) return new Response('Export failed', { status: 500 });
  const headers = ['Date', 'Receipt', 'Student', 'Admission number', 'Class', 'Guardian', 'Email', 'Mobile', 'Fee category', 'Amount INR', 'Method', 'Status', 'Transaction ID'];
  const rows = (data ?? []).map((row) => [row.created_at, row.receipt_number ?? '', row.student_name, row.admission_number, row.student_class, row.guardian_name, row.guardian_email, row.guardian_mobile, row.fee_category_slug, Number(row.amount_paise) / 100, row.payment_method, row.payment_status, row.transaction_id ?? ''].map(csvCell).join(','));
  return new Response([headers.join(','), ...rows].join('\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="jamia-suffa-fee-payments.csv"' } });
}
