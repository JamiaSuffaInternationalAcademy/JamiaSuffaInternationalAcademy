export type FeeAssignment = { admission_number: string; guardian_email: string; fee_category_slug: string; amount_paise: number };

export function assignedFeeAmount(assignment: FeeAssignment | null, admission: string, email: string, category: string): number | null {
  if (!assignment || assignment.admission_number.trim().toLowerCase() !== admission.trim().toLowerCase() || assignment.guardian_email.toLowerCase() !== email.toLowerCase() || assignment.fee_category_slug !== category) return null;
  const amount = Number(assignment.amount_paise);
  return Number.isSafeInteger(amount) && amount >= 10_000 && amount <= 1_000_000_000 ? amount : null;
}
