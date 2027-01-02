export type PaymentView = 'review' | 'awaiting' | 'verified' | 'failed' | 'all';
export type PaymentConfigForm = { account_holder_name: string; account_number: string; ifsc_code: string; bank_branch: string; bank_mmid: string; bank_account_type: string; qr_code_url: string; qr_code_file_id: string; is_published: boolean; razorpay_enabled: boolean };
type BasePayment = { id: string; created_at: string; verified_at: string | null; receipt_number: string | null; receipt_token: string | null; amount_paise: number; payment_status: string; payment_method: string; transaction_id: string | null; payment_proof_file_id: string | null };
export type FeePayment = BasePayment & { student_name: string; admission_number: string; student_class: string; guardian_name: string; guardian_email: string | null; guardian_mobile: string; fee_category_slug: string; note: string | null; fee_categories?: { name?: string } | null };
export type Donation = BasePayment & { donor_name: string | null; donor_email: string | null; donor_mobile: string | null; is_anonymous: boolean; category_slug: string; donation_categories?: { name?: string } | null };
/** One shape for both record types, so they share the table and review dialog. */
export type PaymentRecord = BasePayment & { title: string; subtitle: string; purpose: string; people: { label: string; value: string | null; href?: string }[]; proofUrl: string; receiptUrl: string };
export type PaymentKind = 'fee' | 'donation';

export const blankConfig: PaymentConfigForm = { account_holder_name: '', account_number: '', ifsc_code: '', bank_branch: '', bank_mmid: '', bank_account_type: '', qr_code_url: '', qr_code_file_id: '', is_published: false, razorpay_enabled: false };

/** Empty database fields arrive as null; the form needs text. */
export function toConfigForm(config: Partial<Record<keyof PaymentConfigForm, string | boolean | null>> | null | undefined): PaymentConfigForm {
  const filled = Object.fromEntries(Object.keys(blankConfig).map((key) => [key, config?.[key as keyof PaymentConfigForm] ?? '']));
  return { ...blankConfig, ...filled, is_published: config?.is_published === true, razorpay_enabled: config?.razorpay_enabled === true };
}

export const rupees = (paise: number) => `₹${(Number(paise) / 100).toLocaleString('en-IN')}`;
export const methodName = (method: string) => method === 'upi' ? 'QR code' : method === 'bank_transfer' ? 'Bank transfer' : method;
export const shortDate = (value: string) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
export const dateTime = (value: string) => new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export function paymentState(payment: BasePayment): { label: string; tone: string } {
  if (payment.payment_method === 'razorpay') {
    if (payment.payment_status === 'authorized') return { label: 'Authorized', tone: 'awaiting' };
    if (payment.payment_status === 'pending') return { label: 'Pending', tone: 'awaiting' };
    if (payment.payment_status === 'failed') return { label: 'Failed', tone: 'failed' };
  }
  if (payment.payment_status === 'pending') return payment.transaction_id ? { label: 'To review', tone: 'review' } : { label: 'No UTR yet', tone: 'awaiting' };
  if (payment.payment_status === 'verified') return { label: 'Approved', tone: 'verified' };
  if (payment.payment_status === 'failed') return { label: 'Rejected', tone: 'failed' };
  return { label: payment.payment_status === 'refunded' ? 'Refunded' : 'Cancelled', tone: 'awaiting' };
}

export function toRecord(kind: PaymentKind, row: FeePayment | Donation): PaymentRecord {
  const verified = row.payment_status === 'verified' && row.receipt_number && row.receipt_token;
  const proofUrl = row.payment_proof_file_id ? `/api/admin/payment-proof?type=${kind}&id=${row.id}` : '';
  const contact = (mobile: string | null, email: string | null) => [
    { label: 'Mobile', value: mobile, href: mobile ? `tel:${mobile}` : undefined },
    { label: 'Email', value: email, href: email ? `mailto:${email}` : undefined },
  ];
  if (kind === 'fee') {
    const fee = row as FeePayment;
    return { ...fee, title: fee.student_name, subtitle: `Enrolment no. ${fee.admission_number} · ${fee.student_class}`, purpose: fee.fee_categories?.name || fee.fee_category_slug, people: [{ label: 'Guardian', value: fee.guardian_name }, ...contact(fee.guardian_mobile, fee.guardian_email), ...(fee.note ? [{ label: 'Reference / note', value: fee.note }] : [])], proofUrl, receiptUrl: verified ? `/api/fee-payments/receipt?feePaymentId=${fee.id}&token=${fee.receipt_token}` : '' };
  }
  const donation = row as Donation;
  return { ...donation, title: donation.donor_name || 'Anonymous donor', subtitle: donation.donor_mobile || donation.donor_email || 'No contact details', purpose: donation.donation_categories?.name || donation.category_slug, people: [{ label: 'Donor', value: donation.donor_name || 'Asked to stay anonymous' }, ...contact(donation.donor_mobile, donation.donor_email)], proofUrl, receiptUrl: verified ? `/api/donations/receipt?donationId=${donation.id}&token=${donation.receipt_token}` : '' };
}

export async function sendAdminRequest(url: string, method: 'POST' | 'PATCH', body: Record<string, unknown>, fallback: string) {
  const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const result = await response.json().catch(() => ({})) as { error?: string; data?: { receipt_number?: string | null; receipt_token?: string | null } };
  if (!response.ok) throw new Error(result.error || fallback);
  return result;
}
