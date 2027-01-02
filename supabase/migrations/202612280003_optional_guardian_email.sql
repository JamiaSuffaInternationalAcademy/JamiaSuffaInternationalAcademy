-- Email is optional on the fee payment form. donations.donor_email is already nullable.
-- Run before deploying the matching code.
alter table public.fee_payments alter column guardian_email drop not null;
