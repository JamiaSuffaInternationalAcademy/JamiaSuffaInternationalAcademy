-- Admin CMS expansion: full page content management, site settings,
-- enquiry workflow fields, admin notifications + realtime, and seed content.

-- ---------------------------------------------------------------------------
-- 1. Page SEO fields
-- ---------------------------------------------------------------------------
alter table public.site_pages add column if not exists seo_canonical text;
alter table public.site_pages add column if not exists seo_og_image text;
alter table public.site_pages add column if not exists seo_noindex boolean not null default false;

-- ---------------------------------------------------------------------------
-- 2. Content items: expand supported sections
-- ---------------------------------------------------------------------------
alter table public.content_items drop constraint if exists content_items_section_check;
alter table public.content_items add constraint content_items_section_check
  check (section in (
    'programs', 'facilities', 'testimonials', 'gallery', 'admissions',
    'hero_banners', 'highlights', 'stats', 'values', 'history',
    'subjects', 'methodology', 'objectives', 'schedule',
    'eligibility', 'steps', 'documents'
  ));

-- Remove duplicate seed rows created by earlier repeated seed runs.
delete from public.content_items a
using public.content_items b
where a.id > b.id
  and a.page_slug = b.page_slug
  and a.section = b.section
  and a.title = b.title
  and a.sort_order = b.sort_order;

-- ---------------------------------------------------------------------------
-- 3. Enquiries: workflow statuses, read state, internal notes
-- ---------------------------------------------------------------------------
alter table public.enquiries drop constraint if exists enquiries_status_check;
update public.enquiries set status = 'accepted' where status = 'resolved';
update public.enquiries set status = 'rejected' where status = 'archived';
alter table public.enquiries add constraint enquiries_status_check
  check (status in ('new', 'contacted', 'in_progress', 'accepted', 'rejected', 'resolved', 'closed'));
alter table public.enquiries add column if not exists is_read boolean not null default false;
alter table public.enquiries add column if not exists internal_notes text not null default '';
alter table public.enquiries add column if not exists updated_by uuid references public.admin_profiles(id) on delete set null;
create index if not exists enquiries_kind_created_at_idx on public.enquiries(kind, created_at desc);
create index if not exists enquiries_unread_idx on public.enquiries(is_read) where is_read = false;

-- ---------------------------------------------------------------------------
-- 4. Site settings (single row, public-readable, admin-managed)
-- ---------------------------------------------------------------------------
create table if not exists public.site_settings (
  id smallint primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;

drop policy if exists site_settings_public_read on public.site_settings;
create policy site_settings_public_read on public.site_settings
  for select to anon, authenticated using (true);

drop policy if exists site_settings_admin_write on public.site_settings;
create policy site_settings_admin_write on public.site_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

insert into public.site_settings (id, data)
values (1, $j${
  "academyName": "Jamia Suffa International Academy ™",
  "shortName": "Jamia Suffa",
  "trustName": "Run by Bring Smile Trust ™",
  "logoUrl": "/logo-Photoroom.png",
  "contact": {
    "email": "Jsiacademy2024.bst@gmail.com",
    "phone": "+91 7011801298",
    "phoneHref": "tel:+917011801298",
    "address": "CND 115, Raju Park, Near Deoli Road, Khanpur & Sainik Farm Gate No. 01, New Delhi, South Delhi – 110062",
    "maps": "https://www.google.com/maps/search/?api=1&query=CND+115%2C+Raju+Park%2C+Near+Deoli+Road%2C+Khanpur%2C+New+Delhi+110062",
    "website": "https://www.jamiasuffa.com"
  },
  "socials": {
    "instagram": "https://www.instagram.com/jamia_suffa_official",
    "facebook": "",
    "youtube": ""
  },
  "navbar": {
    "links": [
      { "label": "About Us", "href": "/about-us" },
      { "label": "Academics", "href": "/academics" },
      { "label": "Programs", "href": "/programs" },
      { "label": "Gallery", "href": "/gallery" },
      { "label": "Admissions", "href": "/admissions" },
      { "label": "Contact", "href": "/contact" }
    ],
    "ctaLabel": "Enquire Now",
    "ctaHref": "/admissions"
  },
  "footer": {
    "description": "Knowledge, character and faith for a better tomorrow.",
    "tagline": "Knowledge · Character · Faith",
    "showWave": true
  },
  "seo": {
    "defaultTitle": "Jamia Suffa International Academy | Knowledge, Character, Faith",
    "defaultDescription": "Integrated Deeni and Dunyawi education at Jamia Suffa International Academy in New Delhi.",
    "defaultOgImage": "/hero-campus-students.webp",
    "siteUrl": "https://www.jamiasuffa.com",
    "allowIndexing": true
  }
}$j$::jsonb)
on conflict (id) do update set data = excluded.data || public.site_settings.data;

-- ---------------------------------------------------------------------------
-- 5. Admin notifications (persistent history + realtime)
-- ---------------------------------------------------------------------------
create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid references public.enquiries(id) on delete cascade,
  kind text not null check (kind in ('admission', 'contact')),
  title text not null,
  message text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists admin_notifications_created_at_idx on public.admin_notifications(created_at desc);
create index if not exists admin_notifications_unread_idx on public.admin_notifications(is_read) where is_read = false;

alter table public.admin_notifications enable row level security;

grant select, update, delete on public.admin_notifications to authenticated;

drop policy if exists admin_notifications_admin_all on public.admin_notifications;
create policy admin_notifications_admin_all on public.admin_notifications
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create or replace function public.notify_admin_on_enquiry()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.admin_notifications (enquiry_id, kind, title, message)
  values (
    new.id,
    new.kind,
    case when new.kind = 'admission' then 'New admission enquiry' else 'New contact enquiry' end,
    new.name || ' · ' || coalesce(nullif(new.grade, ''), new.email)
  );
  return new;
end;
$$;

revoke all on function public.notify_admin_on_enquiry() from public;

drop trigger if exists enquiries_notify_admin on public.enquiries;
create trigger enquiries_notify_admin
  after insert on public.enquiries
  for each row execute function public.notify_admin_on_enquiry();

do $$
begin
  alter publication supabase_realtime add table public.admin_notifications;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- 6. Seed page content defaults (existing values are preserved)
-- ---------------------------------------------------------------------------
update public.site_pages p
set content = d.content || p.content
from (values
  ('home', $j${
    "hero_kicker": "An academy for Deeni & Dunyawi education",
    "hero_title": "Nurturing knowledge. Building character.",
    "hero_accent": "Inspiring futures.",
    "hero_intro": "A centre of quality education rooted in Islamic values and modern academic learning.",
    "hero_image": "/hero-campus-students.webp",
    "hero_cta_primary_label": "Apply Now",
    "hero_cta_primary_href": "/admissions#enquiry",
    "hero_cta_secondary_label": "Admissions Open",
    "hero_cta_secondary_href": "#admissions",
    "about_kicker": "About the academy",
    "about_title": "Jamia Suffa",
    "about_accent": "International Academy",
    "about_body": "Jamia Suffa International Academy, run by Bring Smile Trust in New Delhi, brings Deeni and Dunyawi education together. Students develop a strong Islamic foundation alongside modern academic knowledge, moral values and the confidence to contribute positively to society.",
    "about_image": "/about-academy-library-quran.webp",
    "vision": "To be a leading centre of Deeni and Dunyawi education where faith, knowledge, character and holistic development grow together.",
    "mission": "To provide integrated Islamic and modern education that nurtures sound learning, moral responsibility, personal growth and service to others.",
    "difference_title": "What Makes Us",
    "difference_accent": "Different?",
    "programs_kicker": "A comprehensive range of programs",
    "programs_title": "Our",
    "programs_accent": "Programs",
    "facilities_kicker": "A place to learn and grow",
    "facilities_title": "Campus",
    "facilities_accent": "Facilities",
    "facilities_intro": "Our campus spaces are arranged to support learning, worship, reflection and healthy activity.",
    "facilities_image": "/campus-facilities.webp",
    "gallery_kicker": "Explore our spaces",
    "gallery_title": "A Glimpse of Our",
    "gallery_accent": "Campus Life",
    "testimonials_kicker": "Words from our community",
    "testimonials_title": "What Parents &",
    "testimonials_accent": "Students Say",
    "admissions_kicker": "Admissions open",
    "admissions_title": "Join Jamia Suffa",
    "admissions_accent": "International Academy",
    "admissions_intro": "Begin a purposeful Deeni and Dunyawi education journey built on Islamic values, academic learning and character.",
    "admissions_image": "/admissions-banner.webp",
    "admissions_cta_label": "Apply for admission",
    "admissions_cta_href": "/admissions#enquiry"
  }$j$::jsonb),
  ('about-us', $j${
    "hero_title": "A place where",
    "hero_accent": "purpose takes root.",
    "hero_intro": "Jamia Suffa brings Deeni and Dunyawi education together through Islamic teachings, modern academic knowledge, moral values and holistic growth.",
    "hero_image": "/about-academy-library-quran.webp",
    "story_kicker": "Rooted in values",
    "story_title": "Knowledge that becomes",
    "story_accent": "character.",
    "story_body": "Jamia Suffa brings Deeni and Dunyawi education together: Islamic teachings and moral values alongside modern academic knowledge, with character building and holistic development at the heart of the learner's journey.",
    "vision": "To be a leading centre of Deeni and Dunyawi education where faith, knowledge, character and holistic development grow together.",
    "mission": "To provide integrated Islamic and modern education that nurtures sound learning, moral responsibility, personal growth and service to others.",
    "objective": "To help learners develop sound knowledge, Islamic values, confidence and the ability to contribute positively to society.",
    "identity_kicker": "Deeni and Dunyawi",
    "identity_title": "Two paths,",
    "identity_accent": "one purpose.",
    "identity_intro": "Our educational identity balances revealed knowledge and worldly learning so students grow in faith, understanding and capability.",
    "deeni_title": "Deeni education",
    "deeni_body": "Quran, Hifz, Tajweed, Fiqh, Hadith and Seerah build a sound Islamic foundation, worship and character.",
    "dunyawi_title": "Dunyawi education",
    "dunyawi_body": "Modern academic subjects develop curiosity, communication, problem-solving and confidence for the world ahead.",
    "identity_image": "/campus-entrance.webp",
    "values_kicker": "Our core values",
    "values_title": "Guided by",
    "values_accent": "principle.",
    "history_kicker": "Our journey",
    "history_title": "Growing in",
    "history_accent": "purpose.",
    "history_intro": "From a simple vision to a growing learning community, Jamia Suffa continues to serve families with an education that honours faith and learning."
  }$j$::jsonb),
  ('academics', $j${
    "hero_title": "Learning with",
    "hero_accent": "depth and direction.",
    "hero_intro": "Our Deeni and Dunyawi approach builds an Islamic foundation alongside modern academic knowledge, character and confidence.",
    "hero_image": "/academic-learning.webp",
    "approach_kicker": "Our approach",
    "approach_title": "Strong foundations.",
    "approach_accent": "Open minds.",
    "approach_intro": "Jamia Suffa integrates Deeni and Dunyawi education so students can grow in faith, modern knowledge, moral responsibility and confidence.",
    "curriculum_kicker": "Integrated curriculum",
    "curriculum_title": "Deeni and Dunyawi",
    "curriculum_accent": "in balance.",
    "curriculum_intro": "A curriculum where Quranic learning and modern subjects strengthen one another.",
    "deeni_curriculum": "Islamic Studies through Hifz, Tajweed, Fiqh, Hadith, Seerah and daily practice.",
    "dunyawi_curriculum": "Modern academic learning that builds conceptual understanding, languages, mathematics, sciences and social awareness.",
    "curriculum_image": "/quranic-education.webp",
    "subjects_kicker": "Academic subjects",
    "subjects_title": "What students",
    "subjects_accent": "learn",
    "methodology_kicker": "Teaching methodology",
    "methodology_title": "How we",
    "methodology_accent": "teach",
    "objectives_kicker": "Educational objectives",
    "objectives_title": "What we aim",
    "objectives_accent": "to nurture",
    "day_kicker": "A day at Jamia Suffa",
    "day_title": "Rhythm creates",
    "day_accent": "readiness.",
    "day_intro": "A considered day balances modern academic lessons, Islamic Studies, worship, movement and the friendships that make school feel like a community."
  }$j$::jsonb),
  ('programs', $j${
    "hero_title": "Programs designed",
    "hero_accent": "for the whole child.",
    "hero_intro": "Explore Islamic Studies, modern academics, character development and co-curricular growth.",
    "hero_image": "/co-curricular-activities.webp",
    "section_kicker": "A comprehensive range",
    "section_title": "Our",
    "section_accent": "Programs",
    "section_intro": "Programs designed for the whole child - Islamic Studies, modern academics, character development and co-curricular growth.",
    "islamic_kicker": "Islamic Studies",
    "islamic_title": "Deeni learning with",
    "islamic_accent": "depth.",
    "islamic_intro": "Our Islamic Studies pathway brings Hifz, Tajweed, Fiqh, Hadith and Seerah into a purposeful learning journey alongside modern academic education.",
    "islamic_points": "Hifz and Tajweed\nFiqh, Hadith and Seerah\nModern academics and character development",
    "islamic_image": "/quranic-education.webp"
  }$j$::jsonb),
  ('gallery', $j${
    "hero_title": "See the spirit of",
    "hero_accent": "Jamia Suffa.",
    "hero_intro": "Explore the spaces and learning environment of the academy.",
    "hero_image": "/gallery-01-campus.webp",
    "gallery_kicker": "Around the academy",
    "gallery_title": "Moments of",
    "gallery_accent": "learning & life.",
    "gallery_intro": "A living collection of campus spaces, daily learning and community moments."
  }$j$::jsonb),
  ('admissions', $j${
    "hero_title": "A thoughtful start",
    "hero_accent": "for a bright future.",
    "hero_intro": "Begin your Deeni and Dunyawi education journey with Jamia Suffa.",
    "hero_image": "/admissions-banner.webp",
    "admissions_open": true,
    "admission_session": "2026–27",
    "admissions_note": "Admissions are open for the current academic session. Submit an enquiry and our team will guide you through the next steps.",
    "intro_kicker": "A simple next step",
    "intro_title": "Let's make the first conversation",
    "intro_accent": "easy.",
    "intro_intro": "Share your details and what you are looking for. The admissions team will guide you through the visit, discussion and enrolment process.",
    "eligibility_kicker": "Eligibility criteria",
    "eligibility_title": "Who can",
    "eligibility_accent": "apply?",
    "eligibility_intro": "We welcome families seeking an integrated Deeni and Dunyawi education for their children.",
    "process_kicker": "Application procedure",
    "process_title": "How to",
    "process_accent": "apply",
    "process_intro": "A clear, personal process from your first enquiry to enrolment.",
    "documents_kicker": "Required documents",
    "documents_title": "What to",
    "documents_accent": "bring",
    "documents_intro": "Please keep these documents ready when you visit the academy.",
    "sidebar_image": "/admissions-banner.webp",
    "form_kicker": "Admissions enquiry",
    "form_title": "We'd love to hear",
    "form_accent": "from you."
  }$j$::jsonb),
  ('contact', $j${
    "hero_title": "Let’s begin a",
    "hero_accent": "conversation.",
    "hero_intro": "Contact the academy about admissions, programs, campus visits and general enquiries.",
    "hero_image": "/campus-entrance.webp",
    "contact_kicker": "Find your way here",
    "contact_title": "Visit, call or",
    "contact_accent": "write.",
    "contact_intro": "Our team is ready to help with admissions, programs, campus visits and general enquiries.",
    "form_kicker": "Contact form",
    "form_title": "Send us a",
    "form_accent": "message."
  }$j$::jsonb)
) as d(slug, content)
where p.slug = d.slug;

-- ---------------------------------------------------------------------------
-- 7. Seed programs (reuse existing rows, add missing programs)
-- ---------------------------------------------------------------------------
update public.content_items
set metadata = coalesce(metadata, '{}'::jsonb) || $j${
  "category": "Islamic Studies", "icon": "book-open", "featured": true,
  "duration": "Full-time / Part-time", "level": "All ages"
}$j$::jsonb,
    sort_order = 1,
    is_visible = true,
    updated_at = now()
where page_slug = 'programs' and section = 'programs' and title = 'Islamic Studies';

update public.content_items
set title = 'Modern Academic Learning',
    body = 'A strong foundation in modern academic subjects with a focus on conceptual understanding, curiosity and confidence.',
    media_url = '/academic-learning.webp',
    metadata = coalesce(metadata, '{}'::jsonb) || $j${
      "category": "Modern Academics", "icon": "graduation-cap", "featured": true,
      "duration": "Full-time", "level": "School years"
    }$j$::jsonb,
    sort_order = 2,
    is_visible = true,
    updated_at = now()
where page_slug = 'programs' and section = 'programs' and title = 'Academic Learning';

insert into public.content_items (page_slug, section, title, body, media_url, sort_order, metadata)
select v.page_slug, v.section, v.title, v.body, v.media_url, v.sort_order, v.metadata
from (values
  ('programs', 'programs', 'Islamic Studies', 'Hifz, Tajweed, Fiqh, Hadith and Seerah alongside modern academic education.', '/quranic-education.webp', 1, $j${"category":"Islamic Studies","icon":"book-open","featured":true,"duration":"Full-time / Part-time","level":"All ages"}$j$::jsonb),
  ('programs', 'programs', 'Modern Academic Learning', 'A strong foundation in modern academic subjects with a focus on conceptual understanding, curiosity and confidence.', '/academic-learning.webp', 2, $j${"category":"Modern Academics","icon":"graduation-cap","featured":true,"duration":"Full-time","level":"School years"}$j$::jsonb),
  ('programs', 'programs', 'Co-curricular Activities', 'Sports, creative and skill-based activities for overall growth and teamwork.', '/co-curricular-activities.webp', 3, $j${"category":"Holistic Growth","icon":"trophy","featured":true,"duration":"Throughout the year","level":"All students"}$j$::jsonb),
  ('programs', 'programs', 'Character Development', 'Building discipline, responsibility and strong moral values for life.', '/character-development.webp', 4, $j${"category":"Holistic Growth","icon":"shield-check","featured":true,"duration":"Integrated","level":"All students"}$j$::jsonb),
  ('programs', 'programs', 'Hifz', 'Structured Quran memorisation with guided revision and qualified teachers.', '/quranic-education.webp', 5, $j${"category":"Islamic Studies","icon":"book-open","featured":false,"duration":"Full-time / Part-time","level":"All ages"}$j$::jsonb),
  ('programs', 'programs', 'Tajweed', 'Learn the rules of recitation to read the Quran with clarity, beauty and correctness.', '/quranic-education.webp', 6, $j${"category":"Islamic Studies","icon":"book-open","featured":false,"duration":"Regular classes","level":"All ages"}$j$::jsonb),
  ('programs', 'programs', 'Fiqh', 'Understand practical Islamic rulings and worship through clear, structured lessons.', '/about-academy-library-quran.webp', 7, $j${"category":"Islamic Studies","icon":"landmark","featured":false,"duration":"Regular classes","level":"School years"}$j$::jsonb),
  ('programs', 'programs', 'Hadith', 'Study the words and guidance of the Prophet ﷺ with context and understanding.', '/about-academy-library-quran.webp', 8, $j${"category":"Islamic Studies","icon":"book-open","featured":false,"duration":"Regular classes","level":"School years"}$j$::jsonb),
  ('programs', 'programs', 'Seerah', 'Explore the life and character of the Prophet ﷺ as a guide for everyday living.', '/about-academy-library-quran.webp', 9, $j${"category":"Islamic Studies","icon":"landmark","featured":false,"duration":"Regular classes","level":"School years"}$j$::jsonb),
  -- Homepage
  ('home', 'hero_banners', 'Jamia Suffa campus', 'A place for Deeni and Dunyawi learning', '/hero-campus-students.webp', 1, $j${"alt":"Students at Jamia Suffa International Academy"}$j$::jsonb),
  ('home', 'stats', 'Deeni', 'Islamic foundation', null, 1, $j${"icon":"book-open"}$j$::jsonb),
  ('home', 'stats', 'Dunyawi', 'Modern academics', null, 2, $j${"icon":"graduation-cap"}$j$::jsonb),
  ('home', 'stats', 'Character', 'Moral development', null, 3, $j${"icon":"shield-check"}$j$::jsonb),
  ('home', 'stats', 'Holistic', 'Whole-child growth', null, 4, $j${"icon":"users"}$j$::jsonb),
  ('home', 'highlights', 'Academic excellence', '', null, 1, $j${"icon":"book-open"}$j$::jsonb),
  ('home', 'highlights', 'Islamic values', '', null, 2, $j${"icon":"landmark"}$j$::jsonb),
  ('home', 'highlights', 'Holistic development', '', null, 3, $j${"icon":"leaf"}$j$::jsonb),
  ('home', 'highlights', 'Disciplined environment', '', null, 4, $j${"icon":"shield-check"}$j$::jsonb),
  ('home', 'highlights', 'A supportive learning environment', '', null, 5, $j${"icon":"users"}$j$::jsonb),
  ('home', 'testimonials', 'Deeni learning', 'Islamic Studies grounded in Hifz, Tajweed, Fiqh, Hadith and Seerah.', '/logo-Photoroom.png', 1, $j${"role":"Islamic foundation"}$j$::jsonb),
  ('home', 'testimonials', 'Dunyawi learning', 'Modern academic learning that builds understanding, curiosity and confidence.', '/logo-Photoroom.png', 2, $j${"role":"Modern academics"}$j$::jsonb),
  ('home', 'testimonials', 'Holistic growth', 'A purposeful environment for moral development, character and service.', '/logo-Photoroom.png', 3, $j${"role":"Character development"}$j$::jsonb),
  -- About Us
  ('about-us', 'values', 'Faith & sincerity', 'Learning is rooted in Islamic belief, worship and sincere intention.', null, 1, $j${"icon":"landmark"}$j$::jsonb),
  ('about-us', 'values', 'Knowledge & excellence', 'We encourage curiosity, effort and a genuine love of learning.', null, 2, $j${"icon":"book-open"}$j$::jsonb),
  ('about-us', 'values', 'Character & discipline', 'Everyday habits shape responsibility, respect and self-control.', null, 3, $j${"icon":"shield-check"}$j$::jsonb),
  ('about-us', 'values', 'Service & compassion', 'Students learn to contribute positively to family and society.', null, 4, $j${"icon":"heart-handshake"}$j$::jsonb),
  ('about-us', 'values', 'Holistic growth', 'Faith, academics, character and wellbeing grow together.', null, 5, $j${"icon":"sparkles"}$j$::jsonb),
  ('about-us', 'history', 'Our beginning', 'Jamia Suffa International Academy was founded by Bring Smile Trust with a vision to unite Deeni and Dunyawi education.', null, 1, $j${"icon":"sparkles"}$j$::jsonb),
  ('about-us', 'history', 'Growing together', 'A dedicated campus, qualified teachers and a caring community have helped the academy grow steadily.', null, 2, $j${"icon":"users"}$j$::jsonb),
  ('about-us', 'history', 'Today', 'Students continue to learn, worship and grow in a purposeful environment built on faith and academic excellence.', null, 3, $j${"icon":"graduation-cap"}$j$::jsonb),
  ('about-us', 'stats', 'Deeni', 'Islamic foundation', null, 1, $j${"icon":"book-open"}$j$::jsonb),
  ('about-us', 'stats', 'Dunyawi', 'Modern academics', null, 2, $j${"icon":"graduation-cap"}$j$::jsonb),
  ('about-us', 'stats', 'Character', 'Moral development', null, 3, $j${"icon":"shield-check"}$j$::jsonb),
  ('about-us', 'stats', 'Holistic', 'Whole-child growth', null, 4, $j${"icon":"users"}$j$::jsonb),
  -- Academics
  ('academics', 'methodology', 'Build the basics', 'Modern academic learning develops confidence in languages, mathematics, sciences and the humanities.', null, 1, $j${"icon":"book-open","step":"01"}$j$::jsonb),
  ('academics', 'methodology', 'Understand the Deen', 'Islamic Studies develops understanding through Hifz, Tajweed, Fiqh, Hadith and Seerah.', null, 2, $j${"icon":"graduation-cap","step":"02"}$j$::jsonb),
  ('academics', 'methodology', 'Live the values', 'Faith, respect, responsibility and moral development are woven into the learning journey.', null, 3, $j${"icon":"heart-handshake","step":"03"}$j$::jsonb),
  ('academics', 'subjects', 'Quran & Hifz', 'Memorisation and recitation of the Quran with guided revision.', null, 1, $j${"category":"Deeni"}$j$::jsonb),
  ('academics', 'subjects', 'Tajweed', 'Rules and practice of beautiful, accurate Quranic recitation.', null, 2, $j${"category":"Deeni"}$j$::jsonb),
  ('academics', 'subjects', 'Fiqh & Hadith', 'Practical Islamic rulings and the study of prophetic traditions.', null, 3, $j${"category":"Deeni"}$j$::jsonb),
  ('academics', 'subjects', 'Seerah & Islamic history', 'Lessons from the life of the Prophet ﷺ and Islamic civilisation.', null, 4, $j${"category":"Deeni"}$j$::jsonb),
  ('academics', 'subjects', 'Languages', 'Reading, writing and communication skills for confident expression.', null, 5, $j${"category":"Dunyawi"}$j$::jsonb),
  ('academics', 'subjects', 'Mathematics', 'Conceptual understanding and problem-solving through practice.', null, 6, $j${"category":"Dunyawi"}$j$::jsonb),
  ('academics', 'subjects', 'Science', 'Curiosity, observation and scientific thinking through guided learning.', null, 7, $j${"category":"Dunyawi"}$j$::jsonb),
  ('academics', 'subjects', 'Social studies', 'Awareness of community, citizenship and the wider world.', null, 8, $j${"category":"Dunyawi"}$j$::jsonb),
  ('academics', 'objectives', 'Sound knowledge', 'Build strong foundations in both Islamic and modern academic subjects.', null, 1, $j${"icon":"book-open"}$j$::jsonb),
  ('academics', 'objectives', 'Moral character', 'Nurture honesty, responsibility, respect and self-discipline.', null, 2, $j${"icon":"shield-check"}$j$::jsonb),
  ('academics', 'objectives', 'Confidence & curiosity', 'Help learners ask questions, think clearly and communicate well.', null, 3, $j${"icon":"sparkles"}$j$::jsonb),
  ('academics', 'objectives', 'Service & purpose', 'Encourage learners to contribute positively to their community.', null, 4, $j${"icon":"heart-handshake"}$j$::jsonb),
  ('academics', 'schedule', 'Modern academics', 'Concepts introduced with clarity and practised with purpose.', null, 1, $j${"icon":"clock"}$j$::jsonb),
  ('academics', 'schedule', 'Islamic Studies', 'Hifz, Tajweed, Fiqh, Hadith and Seerah taught with care.', null, 2, $j${"icon":"book-open"}$j$::jsonb),
  ('academics', 'schedule', 'Growing together', 'Activities that nurture teamwork, character and service.', null, 3, $j${"icon":"heart-handshake"}$j$::jsonb),
  -- Admissions
  ('admissions', 'highlights', 'Submit an enquiry', '', null, 1, $j${"icon":"check"}$j$::jsonb),
  ('admissions', 'highlights', 'Talk with our team', '', null, 2, $j${"icon":"check"}$j$::jsonb),
  ('admissions', 'highlights', 'Visit the academy', '', null, 3, $j${"icon":"check"}$j$::jsonb),
  ('admissions', 'highlights', 'Choose the right program', '', null, 4, $j${"icon":"check"}$j$::jsonb),
  ('admissions', 'eligibility', 'Age-appropriate placement', 'We welcome children for early years, primary and secondary stages, with placement based on readiness and prior learning.', null, 1, $j${"icon":"users"}$j$::jsonb),
  ('admissions', 'eligibility', 'Commitment to integrated learning', 'Families who value both Deeni and Dunyawi education and want to partner with the academy.', null, 2, $j${"icon":"book-open"}$j$::jsonb),
  ('admissions', 'eligibility', 'Basic documents', 'A completed enquiry, previous school records (if any) and the documents listed below.', null, 3, $j${"icon":"file-text"}$j$::jsonb),
  ('admissions', 'steps', 'Submit the enquiry form', 'Share your details and what you are looking for through the form on this page.', null, 1, $j${"icon":"send","step":"01"}$j$::jsonb),
  ('admissions', 'steps', 'Speak with our team', 'Our admissions team will contact you to understand your child and answer questions.', null, 2, $j${"icon":"phone","step":"02"}$j$::jsonb),
  ('admissions', 'steps', 'Visit the academy', 'See the campus, meet teachers and experience the learning environment first hand.', null, 3, $j${"icon":"map-pin","step":"03"}$j$::jsonb),
  ('admissions', 'steps', 'Complete enrolment', 'Submit the required documents and confirm your child’s place.', null, 4, $j${"icon":"check","step":"04"}$j$::jsonb),
  ('admissions', 'documents', 'Birth certificate', 'A copy of the child’s birth certificate for verification.', null, 1, $j${"icon":"file-text"}$j$::jsonb),
  ('admissions', 'documents', 'Previous academic records', 'Report cards or transfer certificate from the previous school, if applicable.', null, 2, $j${"icon":"graduation-cap"}$j$::jsonb),
  ('admissions', 'documents', 'Passport-size photographs', 'Recent photographs of the child and parents or guardians.', null, 3, $j${"icon":"users"}$j$::jsonb),
  ('admissions', 'documents', 'Address proof', 'Aadhaar card, passport or another valid address proof.', null, 4, $j${"icon":"map-pin"}$j$::jsonb),
  -- Gallery
  ('gallery', 'gallery', 'Campus entrance and grounds', 'The welcoming entrance to Jamia Suffa International Academy.', '/gallery-01-campus.webp', 1, $j${"category":"Campus","media_type":"image"}$j$::jsonb),
  ('gallery', 'gallery', 'Library and reading space', 'A quiet place for reading, reflection and independent study.', '/gallery-02-library.webp', 2, $j${"category":"Learning","media_type":"image"}$j$::jsonb),
  ('gallery', 'gallery', 'Tree-lined campus walkway', 'A calm walkway connecting the academy’s learning spaces.', '/gallery-03-tree-lined-walkway.webp', 3, $j${"category":"Campus","media_type":"image"}$j$::jsonb),
  ('gallery', 'gallery', 'Bright classroom environment', 'Classrooms arranged for focused, engaged learning.', '/gallery-04-classroom.webp', 4, $j${"category":"Learning","media_type":"image"}$j$::jsonb),
  ('gallery', 'gallery', 'Campus life at golden hour', 'A glimpse of everyday life and community at the academy.', '/gallery-05-video-poster.webp', 5, $j${"category":"Community","media_type":"image"}$j$::jsonb)
) as v(page_slug, section, title, body, media_url, sort_order, metadata)
where not exists (
  select 1 from public.content_items ci
  where ci.page_slug = v.page_slug and ci.section = v.section and ci.title = v.title
);

-- Make sure the existing home facilities are visible with sensible ordering.
update public.content_items set sort_order = 1, is_visible = true where page_slug = 'home' and section = 'facilities' and title = 'Classroom learning spaces';
update public.content_items set sort_order = 2, is_visible = true where page_slug = 'home' and section = 'facilities' and title = 'Library and reading space';
update public.content_items set sort_order = 3, is_visible = true where page_slug = 'home' and section = 'facilities' and title = 'Prayer and worship area';
