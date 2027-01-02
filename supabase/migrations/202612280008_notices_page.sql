-- Notices page: a notice can stay listed on /notices whether or not it is the popup.
alter table public.site_notices add column if not exists is_published boolean not null default false;

-- Visitors read a notice once its start time has passed, if it is listed on the
-- Notices page or is a popup that has not ended.
drop policy if exists site_notices_public_read on public.site_notices;
create policy site_notices_public_read on public.site_notices for select to anon, authenticated
  using (public.is_admin() or (
    (starts_at is null or starts_at <= now())
    and (is_published or (is_active and (ends_at is null or ends_at > now())))
  ));

notify pgrst, 'reload schema';
