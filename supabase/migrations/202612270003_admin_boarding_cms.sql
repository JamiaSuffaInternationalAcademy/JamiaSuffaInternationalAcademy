-- Jamia Suffa CMS expansion: boarding, campus facilities and admission options.
-- Run this file in Supabase SQL Editor after 202612270001 and 202612270002.
-- It is additive and preserves existing site_pages/content_items rows.

do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'site_pages'
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ilike '%slug%'
  loop
    execute format('alter table public.site_pages drop constraint %I', constraint_name);
  end loop;
end $$;

alter table public.site_pages
  add constraint site_pages_slug_allowed check (
    slug in ('home', 'about-us', 'academics', 'programs', 'gallery', 'admissions', 'boarding', 'campus-facilities', 'contact')
  );

do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'content_items'
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ilike '%section%'
  loop
    execute format('alter table public.content_items drop constraint %I', constraint_name);
  end loop;
end $$;

alter table public.content_items
  add constraint content_items_section_allowed check (
    section in (
      'programs', 'facilities', 'testimonials', 'gallery', 'admissions',
      'hero_banners', 'highlights', 'stats', 'values', 'history', 'subjects',
      'methodology', 'objectives', 'schedule', 'eligibility', 'steps', 'documents',
      'boarding_options', 'boarding_facilities', 'boarding_daily_life',
      'admission_options', 'campus_facilities', 'campus_daily_life'
    )
  );

create index if not exists content_items_public_order_idx
  on public.content_items(page_slug, section, is_visible, sort_order, created_at);

insert into public.site_pages (slug, title, content, seo_title, seo_description)
values
('boarding', 'Residential Boarding', jsonb_build_object(
  'hero_kicker', 'Residential boarding facility',
  'hero_title', 'A place to learn, live and grow',
  'hero_accent', 'with purpose.',
  'hero_intro', 'A supportive residential environment where Deeni and Dunyawi education, daily routines, meals, personal care and moral tarbiyat come together.',
  'hero_image', '/campus-entrance.webp'
), 'Residential Boarding | Jamia Suffa International Academy', 'Learn about boarding and non-boarding education, residential routines and student support at Jamia Suffa International Academy.'),
('campus-facilities', 'Campus & Facilities', jsonb_build_object(
  'hero_kicker', 'Campus and facilities',
  'hero_title', 'Spaces that support',
  'hero_accent', 'the whole student.',
  'hero_intro', 'Explore the classrooms, hostel, library, prayer, dining and study spaces that shape Jamia Suffa’s educational environment.',
  'hero_image', '/campus-facilities.webp'
), 'Campus & Facilities | Jamia Suffa International Academy', 'Explore the classrooms, library, prayer, residential, study and daily-life spaces at Jamia Suffa International Academy.')
on conflict (slug) do nothing;

insert into public.content_items (page_slug, section, title, body, media_url, sort_order, metadata)
select seed.page_slug, seed.section, seed.title, seed.body, seed.media_url, seed.sort_order, seed.metadata
from (values
  ('home', 'boarding_options', 'Boarding education', 'Residential accommodation, meals, study routines, supervision and Deeni tarbiyat within the academy environment.', null, 1, '{"icon":"bed-double","href":"/boarding"}'::jsonb),
  ('home', 'boarding_options', 'Non-boarding education', 'Day-school learning for students who return home after their academy day.', null, 2, '{"icon":"users","href":"/admissions#enquiry"}'::jsonb),
  ('boarding', 'boarding_options', 'Boarding education', 'Residential accommodation, daily routines, meals, supervision and study support alongside the academy’s learning journey.', null, 1, '{"icon":"bed-double","href":"/admissions#enquiry"}'::jsonb),
  ('boarding', 'boarding_options', 'Non-boarding education', 'Day-school learning for students who return home, with access to the academy’s educational and pastoral environment.', null, 2, '{"icon":"users","href":"/admissions#enquiry"}'::jsonb),
  ('admissions', 'admission_options', 'Boarding education', 'Ask about residential accommodation, meals, daily routines, supervision, study support and Deeni tarbiyat.', null, 1, '{"icon":"bed-double","href":"/boarding"}'::jsonb),
  ('admissions', 'admission_options', 'Non-boarding education', 'Ask about the day-school option for students who return home after their academy day.', null, 2, '{"icon":"users","href":"#enquiry"}'::jsonb),
  ('boarding', 'boarding_facilities', 'Residential accommodation', 'A supervised residential setting designed to give students a settled place to rest, study and grow.', '/campus-entrance.webp', 1, '{"icon":"bed-double","alt":"Jamia Suffa academy entrance and residential environment"}'::jsonb),
  ('boarding', 'boarding_facilities', 'Daily meals and dining', 'Meals, kitchen routines and shared dining support students’ everyday wellbeing and good habits.', '/campus-facilities.webp', 2, '{"icon":"utensils","alt":"Jamia Suffa campus facilities"}'::jsonb),
  ('boarding', 'boarding_facilities', 'A structured daily rhythm', 'The day can hold study, worship, meals, rest and personal care with clear routines and caring supervision.', '/academic-learning.webp', 3, '{"icon":"clock","alt":"Students learning in an academic environment"}'::jsonb),
  ('boarding', 'boarding_facilities', 'Deeni tarbiyat and care', 'Islamic learning, respectful conduct and personal responsibility are part of the wider educational environment.', '/quranic-education.webp', 4, '{"icon":"book-open","alt":"Quranic education at Jamia Suffa"}'::jsonb),
  ('boarding', 'boarding_daily_life', 'Worship and tarbiyat', 'Time and guidance for Islamic learning, worship and character.', null, 1, '{"icon":"book-open"}'::jsonb),
  ('boarding', 'boarding_daily_life', 'Study and revision', 'A calm environment for academic work and Quranic learning.', null, 2, '{"icon":"book-open"}'::jsonb),
  ('boarding', 'boarding_daily_life', 'Personal care', 'Respectful routines that help students build independence and responsibility.', null, 3, '{"icon":"heart-handshake"}'::jsonb),
  ('boarding', 'boarding_daily_life', 'Supervision and safety', 'Clear expectations and caring adult supervision throughout the day.', null, 4, '{"icon":"shield-check"}'::jsonb),
  ('campus-facilities', 'campus_facilities', 'Residential hostel', 'A supervised residential option where students can rest, study and build daily responsibility.', '/campus-entrance.webp', 1, '{"icon":"bed-double","alt":"Jamia Suffa academy residential environment"}'::jsonb),
  ('campus-facilities', 'campus_facilities', 'Classrooms', 'Focused learning spaces for modern academic subjects, discussion and steady progress.', '/gallery-04-classroom.webp', 2, '{"icon":"graduation-cap","alt":"Bright classroom environment at the academy"}'::jsonb),
  ('campus-facilities', 'campus_facilities', 'Kitchen and dining area', 'Shared meal routines encourage hygiene, gratitude, good manners and community.', '/campus-facilities.webp', 3, '{"icon":"utensils","alt":"Jamia Suffa dining and campus facilities"}'::jsonb),
  ('campus-facilities', 'campus_facilities', 'Library and reading', 'A calm place for reading, reflection, independent study and research.', '/gallery-02-library.webp', 4, '{"icon":"book-open","alt":"Jamia Suffa library and reading space"}'::jsonb),
  ('campus-facilities', 'campus_facilities', 'Prayer facility', 'A setting for worship and Islamic learning, woven into the rhythm of academy life.', '/quranic-education.webp', 5, '{"icon":"landmark","alt":"Islamic learning at Jamia Suffa"}'::jsonb),
  ('campus-facilities', 'campus_facilities', 'Study environment', 'Spaces and routines that help students give attention to both Deeni and Dunyawi learning.', '/academic-learning.webp', 6, '{"icon":"book-open","alt":"Students learning in an academic environment"}'::jsonb),
  ('campus-facilities', 'campus_daily_life', 'Students’ daily life', 'Learning, movement, friendship, responsibility and character development belong together.', '/gallery-03-tree-lined-walkway.webp', 1, '{"icon":"heart-handshake","alt":"Tree-lined campus walkway"}'::jsonb)
) as seed(page_slug, section, title, body, media_url, sort_order, metadata)
where not exists (
  select 1 from public.content_items existing
  where existing.page_slug = seed.page_slug and existing.section = seed.section and existing.title = seed.title
);

