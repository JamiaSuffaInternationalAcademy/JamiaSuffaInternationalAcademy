alter table public.donation_payment_config
  add column if not exists bank_branch text,
  add column if not exists bank_mmid text,
  add column if not exists bank_account_type text;

alter table public.fee_payment_config
  add column if not exists bank_branch text,
  add column if not exists bank_mmid text,
  add column if not exists bank_account_type text;

alter table public.donations add column if not exists submitted_reference_key text;
alter table public.fee_payments add column if not exists submitted_reference_key text;
create unique index if not exists donations_submitted_reference_key_uidx on public.donations(submitted_reference_key) where submitted_reference_key is not null;
create unique index if not exists fee_payments_submitted_reference_key_uidx on public.fee_payments(submitted_reference_key) where submitted_reference_key is not null;

create or replace function public.donation_verified_totals()
returns table(verified_count bigint, verified_amount bigint)
language sql stable security invoker set search_path = public
as $$ select count(*), coalesce(sum(amount_paise), 0) from public.donations where payment_status = 'verified' $$;

create or replace function public.fee_verified_totals()
returns table(verified_count bigint, verified_amount bigint)
language sql stable security invoker set search_path = public
as $$ select count(*), coalesce(sum(amount_paise), 0) from public.fee_payments where payment_status = 'verified' $$;

revoke all on function public.donation_verified_totals() from public, anon;
revoke all on function public.fee_verified_totals() from public, anon;
grant execute on function public.donation_verified_totals() to authenticated;
grant execute on function public.fee_verified_totals() to authenticated;

-- Receipt triggers need sequence access when an authenticated administrator approves a payment.
alter function public.issue_donation_receipt() security definer;
alter function public.issue_donation_receipt() set search_path = public, pg_temp;
alter function public.issue_fee_receipt() security definer;
alter function public.issue_fee_receipt() set search_path = public, pg_temp;

-- Seed only completely empty, unpublished configurations for administrator review.
update public.donation_payment_config
set account_holder_name = 'BRING SMILE TRUST', account_number = '50100784700556',
    ifsc_code = 'HDFC0004209', bank_branch = 'DEVLI ROAD KHANPUR',
    bank_mmid = '9240579', bank_account_type = 'Savings Account'
where is_published = false and account_holder_name is null and account_number is null and ifsc_code is null;

update public.fee_payment_config
set account_holder_name = 'BRING SMILE TRUST', account_number = '50100784700556',
    ifsc_code = 'HDFC0004209', bank_branch = 'DEVLI ROAD KHANPUR',
    bank_mmid = '9240579', bank_account_type = 'Savings Account'
where is_published = false and account_holder_name is null and account_number is null and ifsc_code is null;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

do $$
begin
  if exists (select 1 from storage.buckets where id = 'payment-proofs' and public = true) then
    raise exception 'The payment-proofs bucket must be private';
  end if;
end $$;

create or replace function public.notify_payment_submission()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.transaction_id is null and new.transaction_id is not null then
    insert into public.admin_notifications (kind, title, message)
    values (
      case when tg_table_name = 'donations' then 'donation' else 'fee_payment' end,
      case when tg_table_name = 'donations' then 'Donation submitted' else 'Fee payment submitted' end,
      'A payment submission is ready for review.'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists donations_submission_notification on public.donations;
create trigger donations_submission_notification after update of transaction_id on public.donations
for each row execute function public.notify_payment_submission();

drop trigger if exists fee_submission_notification on public.fee_payments;
create trigger fee_submission_notification after update of transaction_id on public.fee_payments
for each row execute function public.notify_payment_submission();

-- Submissions must pass through the validated server endpoints.
revoke insert on public.donations, public.fee_payments from anon, authenticated;
revoke insert (donor_name, donor_email, donor_mobile, category_slug, amount_paise, is_anonymous, payment_method, transaction_id, donor_note, checkout_request_id) on public.donations from anon, authenticated;
revoke insert (student_name, admission_number, student_class, guardian_name, guardian_email, guardian_mobile, fee_category_slug, amount_paise, payment_method, note, checkout_request_id) on public.fee_payments from anon, authenticated;
