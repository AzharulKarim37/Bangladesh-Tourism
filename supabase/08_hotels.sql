-- Star ratings, websites and map positions for hotels and resorts.
-- Run after 07_trip_start.sql. Safe to run more than once. Existing places to stay are kept.

begin;

alter table public.accommodations
  add column if not exists stars smallint,
  add column if not exists website text,
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

alter table public.accommodations
  drop constraint if exists accommodations_stars_check,
  drop constraint if exists accommodations_website_check,
  drop constraint if exists accommodations_position_check;
alter table public.accommodations
  add constraint accommodations_stars_check check (stars between 1 and 5),
  add constraint accommodations_website_check check (website ~ '^https?://' and char_length(website) <= 300),
  add constraint accommodations_position_check check (
    (latitude is null) = (longitude is null)
    and latitude between 20 and 27 and longitude between 88 and 93
  );

-- Beaches to measure from. Positions are approximate; correct them in the admin panel if needed.
insert into public.attractions (destination_id, name)
select id, 'Sugandha Beach' from public.destinations where slug = 'coxs-bazar'
on conflict (destination_id, name) do nothing;

update public.attractions a set latitude = v.latitude, longitude = v.longitude
from (values
  ('Sugandha Beach', 21.4237, 91.9772),
  ('Laboni Beach', 21.4282, 91.9730),
  ('Himchari', 21.3551, 92.0257)
) as v (name, latitude, longitude), public.destinations d
where d.slug = 'coxs-bazar' and a.destination_id = d.id and a.name = v.name and a.latitude is null;

commit;

-- Makes the new columns available to the website immediately.
notify pgrst, 'reload schema';

select 'Hotels are ready' as result;
