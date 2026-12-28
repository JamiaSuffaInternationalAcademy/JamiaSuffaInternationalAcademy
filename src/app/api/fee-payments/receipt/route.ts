import { getSupabaseAdminClient } from '@/lib/supabase/server';
import { buildReceiptHtml } from '@/lib/payments/receipt';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const feePaymentId = url.searchParams.get('feePaymentId');
  const token = url.searchParams.get('token');
  if (!feePaymentId || !token) return new Response('Receipt not found.', { status: 404 });
  const { data: payment } = await getSupabaseAdminClient().from('fee_payments').select('receipt_number,receipt_token,receipt_issued_at,student_name,admission_number,student_class,guardian_name,guardian_email,guardian_mobile,fee_category_slug,amount_paise,payment_method,transaction_id').eq('id', feePaymentId).eq('receipt_token', token).eq('payment_status', 'verified').maybeSingle();
  if (!payment?.receipt_number) return new Response('Receipt not found.', { status: 404 });
  const html = buildReceiptHtml({ title: 'Fee payment receipt', receiptNumber: payment.receipt_number, date: new Date(payment.receipt_issued_at || Date.now()).toLocaleDateString('en-IN'), name: payment.guardian_name, email: payment.guardian_email, mobile: payment.guardian_mobile, rows: [['Student', payment.student_name], ['Enrolment number', payment.admission_number], ['Class', payment.student_class], ['Fee category', payment.fee_category_slug], ['Amount', `Rs ${(Number(payment.amount_paise) / 100).toLocaleString('en-IN')}`], ['Transaction reference', payment.transaction_id || '—']], note: 'Please retain this receipt for your academic fee records.' });
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Disposition': `attachment; filename="${payment.receipt_number}.html"`, 'Cache-Control': 'private, no-store' } });
}
