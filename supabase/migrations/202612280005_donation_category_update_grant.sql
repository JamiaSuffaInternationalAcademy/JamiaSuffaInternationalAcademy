-- Administrators edit donation categories from /admin/donations. The RLS policy
-- (public.is_admin()) already limits who can write, but the table privilege was
-- never granted, so every save failed with "permission denied".
grant update on public.donation_categories to authenticated;
