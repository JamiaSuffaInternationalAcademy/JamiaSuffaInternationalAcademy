-- Point the map link at the academy's own Google Maps listing.
-- Only replaces the original seeded link, never one set by an administrator.
update public.site_settings
set data = jsonb_set(data, '{contact,maps}', to_jsonb('https://www.google.com/maps/search/?api=1&query=Jamia+Suffa+International+Academy%2C+Khanpur%2C+New+Delhi'::text))
where id = 1
  and data #>> '{contact,maps}' = 'https://www.google.com/maps/search/?api=1&query=CND+115%2C+Raju+Park%2C+Near+Deoli+Road%2C+Khanpur%2C+New+Delhi+110062';
