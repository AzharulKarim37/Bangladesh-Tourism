-- Routes for the journey planner: city to city, then step by step to the destination.
-- Run after 10_visited_districts.sql. Safe to run more than once.

begin;

-- City to city, usable in both directions. Towns are the names in src/lib/starts.js.
create table if not exists public.city_links (
  id bigint generated always as identity primary key,
  town_a text not null check (town_a ~ '^[a-z]{2,30}$'),
  town_b text not null check (town_b ~ '^[a-z]{2,30}$'),
  mode text not null check (mode in ('bus', 'train', 'flight', 'launch')),
  operator text check (char_length(operator) <= 120),
  fare_bdt integer check (fare_bdt >= 0),
  duration_minutes integer check (duration_minutes > 0),
  note text check (char_length(note) <= 255),
  is_active boolean not null default true,
  check (town_a <> town_b)
);

-- From where people arrive in a city to a destination.
create table if not exists public.local_routes (
  id bigint generated always as identity primary key,
  destination_id bigint not null references public.destinations (id) on delete cascade,
  town text not null check (town ~ '^[a-z]{2,30}$'),
  arrive_by text not null check (arrive_by in ('bus', 'train', 'flight', 'launch')),
  start_name text not null check (char_length(start_name) between 1 and 120),
  note text check (char_length(note) <= 255),
  is_active boolean not null default true
);
create index if not exists local_routes_destination_idx on public.local_routes (destination_id);

-- Every step starts where the one before it ended. seats is only set when the fare is for a whole vehicle.
create table if not exists public.local_steps (
  id bigint generated always as identity primary key,
  local_route_id bigint not null references public.local_routes (id) on delete cascade,
  position integer not null check (position between 1 and 50),
  to_name text not null check (char_length(to_name) between 1 and 120),
  mode text not null check (mode in ('local', 'cng', 'auto', 'rickshaw', 'bus', 'leguna', 'car', 'boat', 'walk')),
  fare_bdt integer check (fare_bdt >= 0),
  seats integer check (seats between 1 and 100),
  duration_minutes integer check (duration_minutes > 0),
  note text check (char_length(note) <= 255)
);
create index if not exists local_steps_route_idx on public.local_steps (local_route_id);

revoke all on public.city_links, public.local_routes, public.local_steps from anon, authenticated;
grant select on public.city_links, public.local_routes, public.local_steps to anon, authenticated;
grant insert, update, delete on public.city_links, public.local_routes, public.local_steps to authenticated;

alter table public.city_links enable row level security;
alter table public.local_routes enable row level security;
alter table public.local_steps enable row level security;

drop policy if exists "Read active city links" on public.city_links;
create policy "Read active city links" on public.city_links for select to anon, authenticated using (is_active);
drop policy if exists "Read active local routes" on public.local_routes;
create policy "Read active local routes" on public.local_routes for select to anon, authenticated using (is_active);
-- Steps are visible when their route is.
drop policy if exists "Read local steps" on public.local_steps;
create policy "Read local steps" on public.local_steps for select to anon, authenticated
  using (exists (select 1 from public.local_routes r where r.id = local_route_id));

drop policy if exists "Admins manage city links" on public.city_links;
create policy "Admins manage city links" on public.city_links for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists "Admins manage local routes" on public.local_routes;
create policy "Admins manage local routes" on public.local_routes for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists "Admins manage local steps" on public.local_steps;
create policy "Admins manage local steps" on public.local_steps for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- A first example, Sylhet railway station to Jaflong. Only added while there are no routes at all.
with route as (
  insert into public.local_routes (destination_id, town, arrive_by, start_name)
  select id, 'sylhet', 'train', 'Sylhet railway station' from public.destinations
  where slug = 'jaflong' and not exists (select 1 from public.local_routes)
  returning id
)
insert into public.local_steps (local_route_id, position, to_name, mode, fare_bdt)
select route.id, step.position, step.to_name, 'local', step.fare
from route, (values (1, 'Bondor', 20), (2, 'Jaflong', 150)) as step (position, to_name, fare);

insert into public.city_links (town_a, town_b, mode)
select 'chattogram', 'sylhet', 'bus' where not exists (select 1 from public.city_links);

commit;

-- Makes the new tables available to the website immediately.
notify pgrst, 'reload schema';

select 'Journey routes are ready' as result;
