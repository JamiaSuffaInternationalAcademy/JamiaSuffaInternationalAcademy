create extension if not exists pgcrypto;

create table if not exists public.admin_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'editor' check (role in ('admin', 'editor')),
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug in ('home', 'about-us', 'academics', 'programs', 'gallery', 'admissions', 'contact')),
  title text not null,
  content jsonb not null default '{}'::jsonb,
  seo_title text,
  seo_description text,
  is_published boolean not null default true,
  updated_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  page_slug text not null references public.site_pages(slug) on delete cascade,
  section text not null check (section in ('programs', 'facilities', 'testimonials', 'gallery', 'admissions')),
  title text not null,
  body text not null default '',
  media_url text,
  media_file_id text,
  metadata jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  updated_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  file_id text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  uploaded_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'admission' check (kind in ('admission', 'contact')),
  name text not null,
  email text not null,
  phone text not null,
  grade text,
  message text not null,
  status text not null default 'new' check (status in ('new', 'in_progress', 'resolved', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists content_items_page_section_order_idx on public.content_items(page_slug, section, sort_order);
create index if not exists content_items_visibility_idx on public.content_items(is_visible);
create index if not exists enquiries_status_created_at_idx on public.enquiries(status, created_at desc);
create index if not exists enquiries_email_idx on public.enquiries(email);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_profiles
    where id = auth.uid() and role in ('admin', 'editor')
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

alter table public.admin_profiles enable row level security;
alter table public.site_pages enable row level security;
alter table public.content_items enable row level security;
alter table public.media_assets enable row level security;
alter table public.enquiries enable row level security;

drop policy if exists admin_profiles_self on public.admin_profiles;
create policy admin_profiles_self on public.admin_profiles for select to authenticated using (id = auth.uid());

drop policy if exists site_pages_public_read on public.site_pages;
create policy site_pages_public_read on public.site_pages for select to anon, authenticated using (is_published = true or public.is_admin());
drop policy if exists site_pages_admin_write on public.site_pages;
create policy site_pages_admin_write on public.site_pages for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists content_items_public_read on public.content_items;
create policy content_items_public_read on public.content_items for select to anon, authenticated using (is_visible = true or public.is_admin());
drop policy if exists content_items_admin_write on public.content_items;
create policy content_items_admin_write on public.content_items for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists media_assets_admin_only on public.media_assets;
create policy media_assets_admin_only on public.media_assets for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists enquiries_public_insert on public.enquiries;
create policy enquiries_public_insert on public.enquiries for insert to anon, authenticated with check (status = 'new');
drop policy if exists enquiries_admin_read on public.enquiries;
create policy enquiries_admin_read on public.enquiries for select to authenticated using (public.is_admin());
drop policy if exists enquiries_admin_update on public.enquiries;
create policy enquiries_admin_update on public.enquiries for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists enquiries_admin_delete on public.enquiries;
create policy enquiries_admin_delete on public.enquiries for delete to authenticated using (public.is_admin());

insert into public.site_pages (slug, title, content, seo_title, seo_description)
values
('home', 'Homepage', '{"hero_kicker":"An academy for Deeni & Dunyawi education","hero_title":"Nurturing knowledge. Building character.","hero_accent":"Inspiring futures.","hero_intro":"A centre of quality education rooted in Islamic values and modern academic learning.","hero_image":"/hero-campus-students.webp"}', 'Jamia Suffa International Academy | Deeni and Dunyawi Education', 'Jamia Suffa International Academy provides integrated Deeni and Dunyawi education rooted in Islamic values, academic excellence and character.'),
('about-us', 'About Us', '{"hero_title":"A place where","hero_accent":"purpose takes root.","hero_intro":"Jamia Suffa brings Deeni and Dunyawi education together through Islamic teachings, modern academic knowledge, moral values and holistic growth.","hero_image":"/about-academy-library-quran.webp"}', 'About Us | Jamia Suffa International Academy', 'Discover Jamia Suffa’s Deeni and Dunyawi educational approach, vision and mission.'),
('academics', 'Academics', '{"hero_title":"Learning with","hero_accent":"depth and direction.","hero_intro":"Our Deeni and Dunyawi approach builds an Islamic foundation alongside modern academic knowledge, character and confidence.","hero_image":"/academic-learning.webp"}', 'Academics | Jamia Suffa International Academy', 'Explore integrated Islamic Studies and modern academic learning at Jamia Suffa.'),
('programs', 'Programs', '{"hero_title":"Programs designed","hero_accent":"for the whole child.","hero_intro":"Explore Islamic Studies, modern academics, character development and co-curricular growth.","hero_image":"/co-curricular-activities.webp"}', 'Programs | Jamia Suffa International Academy', 'Explore Hifz, Tajweed, Fiqh, Hadith and Seerah alongside modern academic programs.'),
('gallery', 'Gallery', '{"hero_title":"See the spirit of","hero_accent":"Jamia Suffa.","hero_intro":"Explore the spaces and learning environment of the academy.","hero_image":"/gallery-01-campus.webp"}', 'Gallery | Jamia Suffa International Academy', 'Explore Jamia Suffa campus and learning spaces.'),
('admissions', 'Admissions', '{"hero_title":"A thoughtful start","hero_accent":"for a bright future.","hero_intro":"Begin your Deeni and Dunyawi education journey with Jamia Suffa.","hero_image":"/admissions-banner.webp"}', 'Admissions | Jamia Suffa International Academy', 'Start an enquiry about Deeni and Dunyawi education at Jamia Suffa.'),
('contact', 'Contact', '{"hero_title":"Let’s begin a","hero_accent":"conversation.","hero_intro":"Contact the academy about admissions, programs, campus visits and general enquiries.","hero_image":"/campus-entrance.webp"}', 'Contact | Jamia Suffa International Academy', 'Contact Jamia Suffa International Academy about admissions and programs.')
on conflict (slug) do update set title = excluded.title, content = excluded.content, seo_title = excluded.seo_title, seo_description = excluded.seo_description;

insert into public.content_items (page_slug, section, title, body, media_url, sort_order)
values
('programs', 'programs', 'Islamic Studies', 'Hifz, Tajweed, Fiqh, Hadith and Seerah alongside modern academic education.', '/quranic-education.webp', 1),
('programs', 'programs', 'Academic Learning', 'A strong foundation in modern academic subjects with conceptual understanding.', '/academic-learning.webp', 2),
('home', 'facilities', 'Classroom learning spaces', 'Spaces arranged for focused modern academic learning.', '/campus-facilities.webp', 1),
('home', 'facilities', 'Library and reading space', 'A space for reading, reflection and independent learning.', '/gallery-02-library.webp', 2),
('home', 'facilities', 'Prayer and worship area', 'A place that supports worship and Islamic learning.', '/about-academy-library-quran.webp', 3)
on conflict do nothing;
