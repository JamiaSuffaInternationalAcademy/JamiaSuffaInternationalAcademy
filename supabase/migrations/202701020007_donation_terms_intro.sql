update public.site_pages
set content = jsonb_set(
  coalesce(content, '{}'::jsonb),
  '{terms_intro}',
  to_jsonb('For donors wishing to avail tax benefits under Section 80G of the Income Tax Act, the following conditions apply:'::text)
)
where slug = 'donate';
