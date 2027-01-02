type DatabaseError = { code: string };

export function paymentSchemaError(error: DatabaseError, feature: 'fee' | 'donation'): string {
  if (error.code === '42501') {
    return feature === 'fee'
      ? 'The server lacks permission to read fee payment data. Check the service-role grants, including the fee assignment service-access migration.'
      : 'The server does not have permission to check donation payments. Check the Supabase service-role grants.';
  }
  if (['42P01', '42703', 'PGRST204', 'PGRST205'].includes(error.code)) {
    return feature === 'fee'
      ? 'The fee payment database schema is incomplete. Apply the Razorpay and fee assignment migrations.'
      : 'The donation payment database schema is incomplete. Apply the Razorpay migration.';
  }
  return 'The server could not check the payment database. Check the Supabase connection and server credentials, then try again.';
}
