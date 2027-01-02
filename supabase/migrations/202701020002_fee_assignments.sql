create table if not exists public.fee_assignments (
  id uuid primary key default gen_random_uuid(),
  admission_number text not null check (length(trim(admission_number)) between 1 and 60),
  guardian_email text not null check (length(trim(guardian_email)) between 3 and 254),
  fee_category_slug text not null references public.fee_categories(slug),
  billing_period text not null check (length(trim(billing_period)) between 1 and 80),
  amount_paise integer not null check (amount_paise between 10000 and 1000000000),
  created_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index if not exists fee_assignments_charge_uidx
  on public.fee_assignments (lower(trim(admission_number)), fee_category_slug, lower(trim(billing_period)));

alter table public.fee_assignments enable row level security;
revoke all on public.fee_assignments from public, anon, authenticated;
grant select, insert on public.fee_assignments to authenticated;
drop policy if exists fee_assignments_admin_read on public.fee_assignments;
create policy fee_assignments_admin_read on public.fee_assignments
  for select to authenticated using (public.is_admin());
drop policy if exists fee_assignments_admin_insert on public.fee_assignments;
create policy fee_assignments_admin_insert on public.fee_assignments
  for insert to authenticated with check (public.is_admin() and created_by = auth.uid());

alter table public.fee_payments add column if not exists fee_assignment_id uuid references public.fee_assignments(id);
create unique index if not exists fee_payments_assignment_uidx
  on public.fee_payments(fee_assignment_id) where fee_assignment_id is not null;
