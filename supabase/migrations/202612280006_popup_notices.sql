-- Popup notices shown on the public website and managed from /admin/notices.
create table if not exists public.site_notices (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  message text not null default '' check (char_length(message) <= 1000),
  image_url text,
  image_file_id text,
  show_text boolean not null default true,
  link_url text,
  link_label text,
  pages text not null default 'home' check (pages in ('home', 'all')),
  frequency text not null default 'session' check (frequency in ('always', 'session', 'daily', 'once')),
  display text not null default 'center' check (display in ('center', 'corner')),
  size text not null default 'medium' check (size in ('small', 'medium', 'large')),
  delay_seconds integer not null default 1 check (delay_seconds between 0 and 60),
  auto_close_seconds integer not null default 0 check (auto_close_seconds between 0 and 120),
  is_active boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  updated_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (starts_at is null or ends_at is null or ends_at > starts_at)
);

create index if not exists site_notices_active_idx on public.site_notices(created_at desc) where is_active;

alter table public.site_notices enable row level security;

-- Visitors can only read notices that are switched on and inside their dates.
drop policy if exists site_notices_public_read on public.site_notices;
create policy site_notices_public_read on public.site_notices for select to anon, authenticated
  using ((is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())) or public.is_admin());
drop policy if exists site_notices_admin_write on public.site_notices;
create policy site_notices_admin_write on public.site_notices for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

revoke all on public.site_notices from anon, authenticated;
grant select on public.site_notices to anon;
grant select, insert, update, delete on public.site_notices to authenticated;

notify pgrst, 'reload schema';
