alter table public.donations
  add column if not exists payment_proof_url text,
  add column if not exists payment_proof_file_id text;

alter table public.fee_payments
  add column if not exists payment_proof_url text,
  add column if not exists payment_proof_file_id text;
