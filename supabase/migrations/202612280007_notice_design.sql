-- Optional letterhead design (colours, schedule rows, points, signatures) for popup notices.
-- Empty means the notice is a plain picture or message.
alter table public.site_notices add column if not exists design jsonb;
alter table public.site_notices drop constraint if exists site_notices_design_check;
alter table public.site_notices add constraint site_notices_design_check
  check (design is null or (jsonb_typeof(design) = 'object' and char_length(design::text) <= 20000));

notify pgrst, 'reload schema';
