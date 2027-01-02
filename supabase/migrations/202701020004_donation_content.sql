alter table public.site_pages drop constraint if exists site_pages_slug_allowed;
alter table public.site_pages add constraint site_pages_slug_allowed check (
  slug in ('home', 'about-us', 'academics', 'programs', 'gallery', 'admissions', 'boarding', 'campus-facilities', 'contact', 'donate')
);

alter table public.content_items drop constraint if exists content_items_section_allowed;
alter table public.content_items add constraint content_items_section_allowed check (
  section in (
    'programs', 'facilities', 'testimonials', 'gallery', 'admissions',
    'hero_banners', 'highlights', 'stats', 'values', 'history', 'subjects',
    'methodology', 'objectives', 'schedule', 'eligibility', 'steps', 'documents',
    'boarding_options', 'boarding_facilities', 'boarding_daily_life',
    'admission_options', 'campus_facilities', 'campus_daily_life',
    'donation_terms', 'donation_support'
  )
);

insert into public.site_pages (slug, title, content)
values ('donate', 'Donation page', '{}'::jsonb)
on conflict (slug) do nothing;

-- Contacts refer to existing Website Settings; no contact data is copied into this migration.
insert into public.content_items (page_slug, section, title, body, metadata, sort_order, is_visible)
select 'donate', 'donation_support', contact.title, '', jsonb_build_object('contact_type', contact.kind), contact.position, true
from (values ('Email address', 'site_email', 1), ('Phone number', 'site_phone', 2)) as contact(title, kind, position)
where not exists (select 1 from public.content_items where page_slug = 'donate' and section = 'donation_support');
