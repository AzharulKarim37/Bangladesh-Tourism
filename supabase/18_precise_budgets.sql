-- More precise budgets: food, local travel and entry fees apart, and fares for each travel style.
-- Run after 17_spot_details.sql. Safe to run more than once. It deletes nothing.

begin;

-- ---------- Destinations: food and local travel per person per day ----------

alter table public.destinations
  add column if not exists food_min_bdt integer,
  add column if not exists food_max_bdt integer,
  add column if not exists local_min_bdt integer,
  add column if not exists local_max_bdt integer,
  -- The day an admin last checked the food, local travel and room prices. Empty means they are estimates.
  add column if not exists prices_checked_on date;

-- Splits the old daily cost: 60% food and 40% local travel. A single amount becomes a range around it.
with old as (
  select id,
    case when daily_cost_max_bdt = daily_cost_bdt then daily_cost_bdt * 0.75 else daily_cost_bdt end as low,
    case when daily_cost_max_bdt = daily_cost_bdt then daily_cost_bdt * 1.25 else daily_cost_max_bdt end as high
  from public.destinations where food_min_bdt is null
)
update public.destinations d set
  food_min_bdt = round(low * 0.06) * 10, food_max_bdt = round(high * 0.06) * 10,
  local_min_bdt = round(low * 0.04) * 10, local_max_bdt = round(high * 0.04) * 10
from old where old.id = d.id;

-- The daily cost is now the sum of the two.
update public.destinations set
  daily_cost_bdt = food_min_bdt + local_min_bdt, daily_cost_max_bdt = food_max_bdt + local_max_bdt
where (daily_cost_bdt, daily_cost_max_bdt) is distinct from (food_min_bdt + local_min_bdt, food_max_bdt + local_max_bdt)
  and food_min_bdt is not null and food_max_bdt is not null and local_min_bdt is not null and local_max_bdt is not null;

alter table public.destinations
  drop constraint if exists destinations_food_range,
  drop constraint if exists destinations_local_range,
  add constraint destinations_food_range check (food_min_bdt >= 0 and food_max_bdt >= food_min_bdt),
  add constraint destinations_local_range check (local_min_bdt >= 0 and local_max_bdt >= local_min_bdt);

-- ---------- Entry fees and activities, paid once ----------

create table if not exists public.place_costs (
  id bigint generated always as identity primary key,
  destination_id bigint not null references public.destinations (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  price_bdt integer not null check (price_bdt >= 0),
  price_max_bdt integer check (price_max_bdt >= price_bdt),
  -- Only set when the price is for a whole boat, jeep or guide.
  seats integer check (seats between 1 and 100),
  -- False for optional extras. Visitors see them, but budgets do not count them.
  in_budget boolean not null default true,
  note text check (char_length(note) <= 255),
  checked_on date
);
create index if not exists place_costs_destination_idx on public.place_costs (destination_id);

revoke all on public.place_costs from anon, authenticated;
grant select on public.place_costs to anon, authenticated;
grant insert, update, delete on public.place_costs to authenticated;
alter table public.place_costs enable row level security;

drop policy if exists "Read costs of published places" on public.place_costs;
create policy "Read costs of published places" on public.place_costs for select to anon, authenticated
  using (exists (select 1 from public.destinations d where d.id = destination_id and d.is_published));
drop policy if exists "Admins manage place costs" on public.place_costs;
create policy "Admins manage place costs" on public.place_costs for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------- Travel styles and check dates ----------

-- An empty style means that the fare is for every kind of traveler.
alter table public.city_links
  add column if not exists style text check (style in ('budget', 'standard', 'comfort')),
  add column if not exists checked_on date;
alter table public.transport_options
  add column if not exists style text check (style in ('budget', 'standard', 'comfort')),
  add column if not exists checked_on date;
alter table public.accommodations add column if not exists checked_on date;
alter table public.itineraries
  add column if not exists travel_style text not null default 'standard' check (travel_style in ('budget', 'standard', 'comfort'));

-- The same function as in 14_share_trips.sql, with the travel style.
create or replace function public.shared_trip(token uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'title', i.title,
    'start_date', i.start_date,
    'start_point', i.start_point,
    'days', i.days,
    'travelers', i.travelers,
    'transport_mode', i.transport_mode,
    'accommodation_type', i.accommodation_type,
    'travel_style', i.travel_style,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id, 'day_number', t.day_number, 'position', t.position,
        'note', t.note, 'destination_id', t.destination_id
      ))
      from public.itinerary_items t where t.itinerary_id = i.id
    ), '[]'::jsonb)
  )
  from public.itineraries i
  join public.profiles p on p.id = i.user_id and p.is_active
  where i.share_token = token;
$$;

revoke execute on function public.shared_trip(uuid) from public;
grant execute on function public.shared_trip(uuid) to anon, authenticated;

-- ---------- First prices ----------

-- Found on public websites in December 2026. Nobody has checked them yet, so checked_on stays empty.
-- A route that already has a fare for the same vehicle and style is left alone.
insert into public.city_links (town_a, town_b, mode, style, fare_bdt, fare_max_bdt)
select 'dhaka', f.town, f.mode, f.style, f.low, f.high
from (values
  ('sylhet', 'bus', 'budget', 624, 796),
  ('sylhet', 'bus', 'standard', 1200, 1400),
  ('coxsbazar', 'bus', 'budget', 900, 1233),
  ('coxsbazar', 'bus', 'standard', 1600, 2250),
  ('coxsbazar', 'bus', 'comfort', 2500, 2800),
  ('rangamati', 'bus', 'budget', 620, 900),
  ('rangamati', 'bus', 'standard', 1200, 1800),
  ('bandarban', 'bus', 'budget', 700, 1000),
  ('bandarban', 'bus', 'standard', 1150, 1800),
  ('khagrachhari', 'bus', 'budget', 620, 850),
  ('khagrachhari', 'bus', 'standard', 900, 1500),
  ('sylhet', 'train', 'budget', 410, null),
  ('sylhet', 'train', 'standard', 788, null),
  ('sylhet', 'train', 'comfort', 943, 1465),
  ('coxsbazar', 'train', 'standard', 1449, null),
  ('coxsbazar', 'train', 'comfort', 1740, 2656)
) as f (town, mode, style, low, high)
where not exists (
  select 1 from public.city_links l
  where l.mode = f.mode and (l.style is null or l.style = f.style) and l.fare_bdt is not null
    and ((l.town_a = 'dhaka' and l.town_b = f.town) or (l.town_b = 'dhaka' and l.town_a = f.town))
);

insert into public.place_costs (destination_id, name, price_bdt, price_max_bdt, seats)
select d.id, c.name, c.low, c.high, c.seats
from (values
  ('lalbagh-fort', 'Entry ticket', 30, null, null),
  ('ahsan-manzil', 'Entry ticket', 20, 40, null),
  ('sonargaon', 'Folk art museum entry', 50, null, null),
  ('ratargul-swamp-forest', 'Entry fee', 50, null, null),
  ('ratargul-swamp-forest', 'Boat through the forest', 700, 1500, 5)
) as c (slug, name, low, high, seats)
join public.destinations d on d.slug = c.slug
where not exists (select 1 from public.place_costs p where p.destination_id = d.id and p.name = c.name);

commit;

-- Makes the changes available to the website immediately.
notify pgrst, 'reload schema';

select 'Precise budgets are ready' as result;
