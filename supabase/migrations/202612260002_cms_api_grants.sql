-- RLS policies restrict which rows these API roles may access. Table privileges
-- are also required for PostgREST to evaluate those policies.
grant usage on schema public to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant select on public.site_pages, public.content_items to anon;
grant insert on public.enquiries to anon;
grant select on public.admin_profiles to authenticated;
grant select, insert, update, delete on public.site_pages, public.content_items, public.media_assets, public.enquiries to authenticated;
