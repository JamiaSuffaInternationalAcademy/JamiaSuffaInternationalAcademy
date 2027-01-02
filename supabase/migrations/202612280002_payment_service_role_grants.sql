-- The donation and fee endpoints write with the server-only secret key, which
-- connects as service_role. That role bypasses RLS but still needs table
-- privileges. Without them every submission fails with "permission denied" (42501).
-- Run after 202612280001_bank_qr_payments.sql.
grant usage on schema public to service_role;
grant select, insert, update on public.donations, public.fee_payments to service_role;

-- Refresh the API schema cache so new columns and functions are visible at once.
notify pgrst, 'reload schema';
