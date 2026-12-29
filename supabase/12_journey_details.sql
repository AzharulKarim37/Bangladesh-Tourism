-- Named routes, departure times, vehicle hours, fare ranges and map positions for the journey planner.
-- Run after 11_journeys.sql. Safe to run more than once. Existing routes and steps are kept.

begin;

alter table public.city_links
  add column if not exists fare_max_bdt integer,
  add column if not exists departures_a text,
  add column if not exists departures_b text;

alter table public.local_routes
  add column if not exists name text,
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

alter table public.local_steps
  add column if not exists fare_max_bdt integer,
  add column if not exists every_minutes integer,
  add column if not exists first_time time,
  add column if not exists last_time time,
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

alter table public.city_links
  drop constraint if exists city_links_fare_max_check,
  drop constraint if exists city_links_departures_check;
alter table public.city_links
  add constraint city_links_fare_max_check check (fare_max_bdt is null or (fare_bdt is not null and fare_max_bdt >= fare_bdt)),
  -- Times such as "08:00, 21:30".
  add constraint city_links_departures_check check (
    departures_a ~ '^([01][0-9]|2[0-3]):[0-5][0-9](, ([01][0-9]|2[0-3]):[0-5][0-9]){0,47}$'
    and departures_b ~ '^([01][0-9]|2[0-3]):[0-5][0-9](, ([01][0-9]|2[0-3]):[0-5][0-9]){0,47}$'
  );

alter table public.local_routes
  drop constraint if exists local_routes_name_check,
  drop constraint if exists local_routes_position_check;
alter table public.local_routes
  add constraint local_routes_name_check check (char_length(name) between 1 and 80),
  add constraint local_routes_position_check check (
    (latitude is null) = (longitude is null)
    and latitude between 20 and 27 and longitude between 88 and 93
  );

alter table public.local_steps
  drop constraint if exists local_steps_fare_max_check,
  drop constraint if exists local_steps_every_check,
  drop constraint if exists local_steps_hours_check,
  drop constraint if exists local_steps_map_check;
alter table public.local_steps
  add constraint local_steps_fare_max_check check (fare_max_bdt is null or (fare_bdt is not null and fare_max_bdt >= fare_bdt)),
  add constraint local_steps_every_check check (every_minutes between 1 and 600),
  add constraint local_steps_hours_check check ((first_time is null) = (last_time is null)),
  add constraint local_steps_map_check check (
    (latitude is null) = (longitude is null)
    and latitude between 20 and 27 and longitude between 88 and 93
  );

commit;

-- Makes the new columns available to the website immediately.
notify pgrst, 'reload schema';

select 'Journey details are ready' as result;
