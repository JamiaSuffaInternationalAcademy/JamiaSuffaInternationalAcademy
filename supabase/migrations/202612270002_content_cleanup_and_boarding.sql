-- Remove the known test testimonial from seeded or edited CMS content.
delete from public.content_items
where lower(title) like '%jsdfha%'
   or lower(body) like '%jsdfha%';

-- Make the homepage state the academy's Deeni, Dunyawi and boarding identity.
update public.site_pages
set content = content || jsonb_build_object(
  'hero_title', 'Deeni and Dunyawi education',
  'hero_accent', 'with purpose.',
  'hero_intro', 'Jamia Suffa is an Islamic educational academy where students learn, worship and grow in a disciplined, nurturing environment — with boarding and non-boarding options.',
  'about_title', 'An Islamic educational academy',
  'about_accent', 'for the whole student.',
  'about_body', 'Jamia Suffa International Academy brings Deeni and Dunyawi education together. Students are supported through Islamic learning, modern academics, disciplined routines, moral tarbiyat and a caring educational environment.',
  'boarding_image', '/campus-entrance.webp'
), updated_at = now()
where slug = 'home';
