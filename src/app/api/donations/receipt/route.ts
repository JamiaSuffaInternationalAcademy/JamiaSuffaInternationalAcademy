import { getSupabaseAdminClient } from '@/lib/supabase/server';
import { buildReceiptHtml } from '@/lib/payments/receipt';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const donationId = url.searchParams.get('donationId');
  const token = url.searchParams.get('token');
  if (!donationId || !token) return new Response('Receipt not found.', { status: 404 });
  const { data: donation, error } = await getSupabaseAdminClient().from('donations').select('receipt_number,receipt_token,receipt_issued_at,donor_name,donor_email,donor_mobile,donation_categories(name),amount_paise,payment_method,transaction_id').eq('id', donationId).eq('receipt_token', token).eq('payment_status', 'verified').maybeSingle();
  if (error) {
    console.error('Unable to load donation receipt:', { code: error.code });
    return new Response('Receipt is temporarily unavailable. Please contact the academy.', { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
  }
  if (!donation?.receipt_number) return new Response('Receipt not found.', { status: 404 });
  const category = donation.donation_categories as unknown as { name: string } | null;
  if (!category?.name) return new Response('Donation category could not be loaded.', { status: 500 });
  const html = buildReceiptHtml({ title: 'Donation receipt', receiptNumber: donation.receipt_number, date: new Date(donation.receipt_issued_at || Date.now()).toLocaleDateString('en-IN'), name: donation.donor_name || 'Anonymous donor', email: donation.donor_email, mobile: donation.donor_mobile, rows: [['Purpose', category.name], ['Amount', `Rs ${(Number(donation.amount_paise) / 100).toLocaleString('en-IN')}`], ['Transaction reference', donation.transaction_id || '—']], note: 'Thank you for supporting education, boarding and essential care. Please retain this receipt for your records.' });
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Disposition': `attachment; filename="${donation.receipt_number}.html"`, 'Cache-Control': 'private, no-store' } });
}
