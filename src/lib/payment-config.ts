export type PaymentConfig = {
  account_holder_name: string | null;
  account_number: string | null;
  ifsc_code: string | null;
  bank_branch: string | null;
  bank_mmid: string | null;
  bank_account_type: string | null;
  qr_code_url: string | null;
  is_published: boolean;
  razorpay_enabled: boolean;
};

export const paymentConfigFields = 'account_holder_name,account_number,ifsc_code,bank_branch,bank_mmid,bank_account_type,qr_code_url,is_published,razorpay_enabled';

export const emptyPaymentConfig: PaymentConfig = {
  account_holder_name: null, account_number: null, ifsc_code: null, bank_branch: null,
  bank_mmid: null, bank_account_type: null, qr_code_url: null, is_published: false, razorpay_enabled: false,
};

export function hasBankDetails(config: PaymentConfig | null): boolean {
  return Boolean(config?.account_holder_name && config.account_number && config.ifsc_code);
}

export function validatePaymentConfig(values: Record<string, unknown>, current: Record<string, unknown> | null): void {
  const merged = { ...current, ...values };
  if (merged.ifsc_code && (typeof merged.ifsc_code !== 'string' || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(merged.ifsc_code))) throw new Error('Enter a valid uppercase IFSC.');
  if (merged.account_number && (typeof merged.account_number !== 'string' || !/^\d{6,20}$/.test(merged.account_number))) throw new Error('Enter a valid account number.');
  if (merged.qr_code_url) {
    let url: URL;
    try { url = new URL(String(merged.qr_code_url)); } catch { throw new Error('Enter a valid HTTPS QR image URL.'); }
    if (url.protocol !== 'https:') throw new Error('The QR image URL must use HTTPS.');
  }
  if (merged.is_published === true) {
    if (!merged.qr_code_url && !(merged.account_holder_name && merged.account_number && merged.ifsc_code)) throw new Error('Add complete bank details or a QR code before publishing.');
  }
}
