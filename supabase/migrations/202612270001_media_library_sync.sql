-- Keep one Media Library row per URL so ImageKit, CMS references and public assets converge safely.
delete from public.media_assets
where id in (
  select id
  from (
    select id, row_number() over (partition by url order by created_at asc, id asc) as duplicate_number
    from public.media_assets
  ) duplicates
  where duplicate_number > 1
);

create unique index if not exists media_assets_url_unique_idx on public.media_assets(url);
create index if not exists media_assets_mime_type_created_at_idx on public.media_assets(mime_type, created_at desc);
