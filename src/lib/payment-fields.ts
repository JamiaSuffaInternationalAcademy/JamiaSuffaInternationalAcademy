// Field rules shared by the donation and fee forms and their API routes.
export const MOBILE_PATTERN = '[6-9][0-9]{9}';
export const MOBILE_HINT = 'Enter a valid 10-digit mobile number.';
export const NAME_PATTERN = "[^0-9<>@#$%*=_+]{2,120}";
export const NAME_HINT = 'Enter a name with at least 2 letters and no numbers.';
export const REFERENCE_PATTERN = '[A-Z0-9]{10,22}';
export const REFERENCE_HINT = 'Enter the 10 to 22 character UTR, using letters and numbers only.';
export const MIN_AMOUNT = 100;
export const MAX_AMOUNT = 10_000_000;
export const AMOUNT_HINT = 'Enter an amount between ₹100 and ₹1,00,00,000.';
export const DONATION_AMOUNT_HINT = 'Enter a whole rupee amount between ₹1 and ₹1,00,00,000.';

/** Keeps digits only and drops a pasted or autofilled +91, 91 or 0 prefix. */
export function cleanMobile(value: string) {
  const digits = value.replace(/\D/g, '');
  const local = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits.length === 11 && digits.startsWith('0') ? digits.slice(1) : digits;
  return local.slice(0, 10);
}

export function cleanReference(value: string) {
  return value.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 22);
}

export function isValidAmount(amount: number) {
  return Number.isSafeInteger(amount) && amount >= MIN_AMOUNT && amount <= MAX_AMOUNT;
}

export function isValidDonationAmount(amount: number) {
  return Number.isSafeInteger(amount) && amount >= 1 && amount <= MAX_AMOUNT;
}
