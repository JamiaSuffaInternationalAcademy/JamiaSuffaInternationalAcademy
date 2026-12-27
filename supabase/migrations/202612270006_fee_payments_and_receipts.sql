create sequence if not exists public.donation_receipt_number_seq;
create sequence if not exists public.fee_receipt_number_seq;

alter table public.donations
  add column if not exists checkout_request_id uuid default gen_random_uuid(),
  add column if not exists receipt_number text,
  add column if not exists receipt_token uuid default gen_random_uuid(),
  add column if not exists receipt_issued_at timestamptz;

update public.donations
set checkout_request_id = gen_random_uuid()
where checkout_request_id is null;

create unique index if not exists donations_checkout_request_id_uidx on public.donations(checkout_request_id);
create unique index if not exists donations_receipt_number_uidx on public.donations(receipt_number);
create unique index if not exists donations_receipt_token_uidx on public.donations(receipt_token);

alter table public.donations drop constraint if exists donations_payment_status_check;
alter table public.donations add constraint donations_payment_status_check
  check (payment_status in ('pending', 'verified', 'failed', 'refunded', 'cancelled'));

create table if not exists public.fee_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  fee_type text not null check (fee_type in ('monthly', 'admission', 'academic', 'other')),
  amount_paise integer check (amount_paise is null or amount_paise > 0),
  is_amount_editable boolean not null default true,
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.fee_payment_config (
  id uuid primary key default gen_random_uuid(),
  account_holder_name text,
  account_number text,
  ifsc_code text,
  bank_name text,
  upi_id text,
  qr_code_url text,
  qr_code_file_id text,
  razorpay_enabled boolean not null default false,
  razorpay_key_id text,
  is_published boolean not null default false,
  updated_by uuid references public.admin_profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.fee_payments (
  id uuid primary key default gen_random_uuid(),
  receipt_number text unique,
  receipt_token uuid not null unique default gen_random_uuid(),
  checkout_request_id uuid not null unique default gen_random_uuid(),
  student_name text not null,
  admission_number text not null,
  student_class text not null,
  guardian_name text not null,
  guardian_email text not null,
  guardian_mobile text not null,
  fee_category_slug text not null references public.fee_categories(slug),
  amount_paise integer not null check (amount_paise > 0),
  payment_method text not null check (payment_method in ('razorpay', 'upi', 'bank_transfer', 'cash', 'other')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'verified', 'failed', 'refunded', 'cancelled')),
  transaction_id text,
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  note text,
  verified_by uuid references public.admin_profiles(id) on delete set null,
  verified_at timestamptz,
  receipt_issued_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.fee_transaction_logs (
  id uuid primary key default gen_random_uuid(),
  fee_payment_id uuid not null references public.fee_payments(id) on delete cascade,
  event_type text not null,
  provider text not null default 'razorpay',
  provider_event_id text,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique(provider, provider_event_id)
);

create index if not exists fee_payments_created_at_idx on public.fee_payments(created_at desc);
create index if not exists fee_payments_status_category_idx on public.fee_payments(payment_status, fee_category_slug);
create index if not exists fee_payments_admission_idx on public.fee_payments(admission_number);
create index if not exists fee_payments_guardian_email_idx on public.fee_payments(guardian_email);

create or replace function public.issue_donation_receipt()
returns trigger
language plpgsql
as $$
begin
  if new.payment_status = 'verified' and new.receipt_number is null then
    new.receipt_number := 'DON-' || to_char(coalesce(new.verified_at, now()), 'YYYY') || '-' || lpad(nextval('public.donation_receipt_number_seq')::text, 6, '0');
    new.receipt_issued_at := coalesce(new.receipt_issued_at, now());
  end if;
  return new;
end;
$$;

create or replace function public.issue_fee_receipt()
returns trigger
language plpgsql
as $$
begin
  if new.payment_status = 'verified' and new.receipt_number is null then
    new.receipt_number := 'FEE-' || to_char(coalesce(new.verified_at, now()), 'YYYY') || '-' || lpad(nextval('public.fee_receipt_number_seq')::text, 6, '0');
    new.receipt_issued_at := coalesce(new.receipt_issued_at, now());
  end if;
  return new;
end;
$$;

drop trigger if exists donations_issue_receipt on public.donations;
create trigger donations_issue_receipt before insert or update of payment_status on public.donations
for each row execute function public.issue_donation_receipt();

drop trigger if exists fee_payments_issue_receipt on public.fee_payments;
create trigger fee_payments_issue_receipt before insert or update of payment_status on public.fee_payments
for each row execute function public.issue_fee_receipt();

alter table public.fee_categories enable row level security;
alter table public.fee_payment_config enable row level security;
alter table public.fee_payments enable row level security;
alter table public.fee_transaction_logs enable row level security;

alter table public.donations drop constraint if exists donations_amount_upper_bound_check;
alter table public.donations add constraint donations_amount_upper_bound_check check (amount_paise <= 1000000000) not valid;
alter table public.fee_payments drop constraint if exists fee_payments_amount_upper_bound_check;
alter table public.fee_payments add constraint fee_payments_amount_upper_bound_check check (amount_paise <= 1000000000) not valid;

drop policy if exists fee_categories_public_read on public.fee_categories;
create policy fee_categories_public_read on public.fee_categories for select to anon, authenticated using (is_visible = true or public.is_admin());
drop policy if exists fee_categories_admin_write on public.fee_categories;
create policy fee_categories_admin_write on public.fee_categories for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists fee_payment_config_public_read on public.fee_payment_config;
create policy fee_payment_config_public_read on public.fee_payment_config for select to anon, authenticated using (is_published = true or public.is_admin());
drop policy if exists fee_payment_config_admin_write on public.fee_payment_config;
create policy fee_payment_config_admin_write on public.fee_payment_config for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists fee_payments_public_insert on public.fee_payments;
create policy fee_payments_public_insert on public.fee_payments for insert to anon, authenticated with check (payment_status = 'pending');
drop policy if exists fee_payments_admin_read on public.fee_payments;
create policy fee_payments_admin_read on public.fee_payments for select to authenticated using (public.is_admin());
drop policy if exists fee_payments_admin_update on public.fee_payments;
create policy fee_payments_admin_update on public.fee_payments for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists fee_logs_admin_only on public.fee_transaction_logs;
create policy fee_logs_admin_only on public.fee_transaction_logs for select to authenticated using (public.is_admin());

grant select on public.fee_categories, public.fee_payment_config to anon, authenticated;
grant insert, update, delete on public.fee_categories to authenticated;
grant insert, update on public.fee_payment_config to authenticated;
revoke insert on public.donations from anon, authenticated;
grant insert (donor_name, donor_email, donor_mobile, category_slug, amount_paise, is_anonymous, payment_method, transaction_id, donor_note, checkout_request_id) on public.donations to anon, authenticated;
revoke insert on public.fee_payments from anon, authenticated;
grant insert (student_name, admission_number, student_class, guardian_name, guardian_email, guardian_mobile, fee_category_slug, amount_paise, payment_method, note, checkout_request_id) on public.fee_payments to anon, authenticated;
grant select, update on public.fee_payments to authenticated;
grant select on public.fee_transaction_logs to authenticated;

alter table public.admin_notifications drop constraint if exists admin_notifications_kind_check;
alter table public.admin_notifications add constraint admin_notifications_kind_check check (kind in ('admission', 'contact', 'donation', 'fee_payment'));

insert into public.fee_categories (slug, name, description, fee_type, is_amount_editable, sort_order)
values
  ('monthly-fees', 'Monthly fees', 'Pay the student’s recurring academic or boarding fee for the selected period.', 'monthly', true, 1),
  ('admission-fees', 'Admission fees', 'Pay the one-time admission or enrolment fee assigned by the academy.', 'admission', true, 2),
  ('academic-fees', 'Academic fees', 'Pay books, activities, examination or other academic charges assigned by the academy.', 'academic', true, 3),
  ('other-academic-fees', 'Other academic fees', 'Use for another academic charge confirmed by the academy office.', 'other', true, 4)
on conflict (slug) do nothing;

insert into public.fee_payment_config (is_published, razorpay_enabled)
select false, false
where not exists (select 1 from public.fee_payment_config);

do $$ begin
  alter publication supabase_realtime add table public.fee_payments;
exception when duplicate_object then null;
end $$;
