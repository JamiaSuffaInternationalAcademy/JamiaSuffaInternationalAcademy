create extension if not exists pgcrypto;

create table if not exists public.donation_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug in ('zakat', 'sadaqah', 'general', 'other')),
  name text not null,
  description text not null default '',
  eligibility text,
  suggested_amounts integer[] not null default '{}',
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.donation_payment_config (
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

create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  donor_name text,
  donor_email text,
  donor_mobile text,
  category_slug text not null references public.donation_categories(slug),
  amount_paise integer not null check (amount_paise > 0),
  is_anonymous boolean not null default false,
  payment_method text not null check (payment_method in ('razorpay', 'upi', 'bank_transfer', 'cash', 'other')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'verified', 'failed', 'refunded')),
  transaction_id text,
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  donor_note text,
  verified_by uuid references public.admin_profiles(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.donation_transaction_logs (
  id uuid primary key default gen_random_uuid(),
  donation_id uuid not null references public.donations(id) on delete cascade,
  event_type text not null,
  provider text not null default 'razorpay',
  provider_event_id text,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique(provider, provider_event_id)
);

create index if not exists donations_created_at_idx on public.donations(created_at desc);
create index if not exists donations_status_category_idx on public.donations(payment_status, category_slug);
create index if not exists donations_email_idx on public.donations(donor_email);

alter table public.admin_notifications drop constraint if exists admin_notifications_kind_check;
alter table public.admin_notifications add constraint admin_notifications_kind_check check (kind in ('admission', 'contact', 'donation'));

alter table public.donation_categories enable row level security;
alter table public.donation_payment_config enable row level security;
alter table public.donations enable row level security;
alter table public.donation_transaction_logs enable row level security;

drop policy if exists donation_categories_public_read on public.donation_categories;
create policy donation_categories_public_read on public.donation_categories for select to anon, authenticated using (is_visible = true or public.is_admin());
drop policy if exists donation_categories_admin_write on public.donation_categories;
create policy donation_categories_admin_write on public.donation_categories for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists donation_payment_public_read on public.donation_payment_config;
create policy donation_payment_public_read on public.donation_payment_config for select to anon, authenticated using (is_published = true or public.is_admin());
drop policy if exists donation_payment_admin_write on public.donation_payment_config;
create policy donation_payment_admin_write on public.donation_payment_config for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists donations_public_insert on public.donations;
create policy donations_public_insert on public.donations for insert to anon, authenticated with check (payment_status = 'pending');
drop policy if exists donations_admin_read on public.donations;
create policy donations_admin_read on public.donations for select to authenticated using (public.is_admin());
drop policy if exists donations_admin_update on public.donations;
create policy donations_admin_update on public.donations for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists donation_logs_admin_only on public.donation_transaction_logs;
create policy donation_logs_admin_only on public.donation_transaction_logs for select to authenticated using (public.is_admin());

grant select on public.donation_categories, public.donation_payment_config to anon, authenticated;
grant insert, update on public.donation_payment_config to authenticated;
grant insert on public.donations to anon, authenticated;
grant select, update on public.donations to authenticated;
grant select on public.donation_transaction_logs to authenticated;

insert into public.donation_categories (slug, name, description, eligibility, suggested_amounts, sort_order)
values
  ('zakat', 'Zakat', 'Fulfil your Zakat obligation by helping eligible children access Deeni and Dunyawi education, boarding, meals and essential care.', 'Please consult a qualified scholar for your personal Zakat calculation and eligibility decision.', '{5000,10000,25000}', 1),
  ('sadaqah', 'Sadaqah', 'A voluntary charity that can help sustain learning, nourishment and a safe residential environment for deserving children.', null, '{1000,2500,5000}', 2),
  ('general', 'General donation', 'Support the academy where the need is greatest across education, boarding, meals, books and essential expenses.', null, '{1000,5000,10000}', 3),
  ('other', 'Other charitable contribution', 'For a specific charitable contribution or a purpose agreed with the academy team.', 'Please contact the academy before sending a restricted contribution.', '{2500,10000,25000}', 4)
on conflict (slug) do nothing;

insert into public.donation_payment_config (is_published, razorpay_enabled)
select false, false
where not exists (select 1 from public.donation_payment_config);

do $$ begin
  alter publication supabase_realtime add table public.donations;
exception when duplicate_object then null;
end $$;
