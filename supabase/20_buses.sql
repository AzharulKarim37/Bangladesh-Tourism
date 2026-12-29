-- Bus companies between big cities, with fares and first and last buses.
-- Run after 19_season_prices.sql. Safe to run more than once.

begin;

-- A route works in both directions.
create table if not exists public.bus_routes (
  id bigint generated always as identity primary key,
  town_a text not null check (town_a ~ '^[a-z]{2,30}$'),
  town_b text not null check (town_b ~ '^[a-z]{2,30}$'),
  duration_minutes integer check (duration_minutes > 0),
  is_active boolean not null default true,
  check (town_a <> town_b)
);
create unique index if not exists bus_routes_pair_idx on public.bus_routes (least(town_a, town_b), greatest(town_a, town_b));

create table if not exists public.bus_services (
  id bigint generated always as identity primary key,
  route_id bigint not null references public.bus_routes (id) on delete cascade,
  company text not null check (char_length(company) between 1 and 120),
  nonac_fare integer check (nonac_fare >= 0),
  nonac_fare_max integer,
  ac_fare integer check (ac_fare >= 0),
  ac_fare_max integer,
  -- From town_a to town_b, and from town_b to town_a. Only a first time means one known bus.
  first_a time,
  last_a time,
  first_b time,
  last_b time,
  counters text check (char_length(counters) <= 500),
  website text check (char_length(website) <= 300 and website ~ '^https?://'),
  status text not null default 'on_time' check (status in ('on_time', 'delayed', 'cancelled')),
  status_note text check (char_length(status_note) <= 255),
  needs_check boolean not null default false,
  checked_on date,
  is_active boolean not null default true,
  unique (route_id, company),
  check (nonac_fare_max is null or (nonac_fare is not null and nonac_fare_max >= nonac_fare)),
  check (ac_fare_max is null or (ac_fare is not null and ac_fare_max >= ac_fare)),
  check (last_a is null or first_a is not null),
  check (last_b is null or first_b is not null)
);

revoke all on public.bus_routes, public.bus_services from anon, authenticated;
grant select on public.bus_routes, public.bus_services to anon, authenticated;
grant insert, update, delete on public.bus_routes, public.bus_services to authenticated;
alter table public.bus_routes enable row level security;
alter table public.bus_services enable row level security;

drop policy if exists "Read active bus routes" on public.bus_routes;
create policy "Read active bus routes" on public.bus_routes for select to anon, authenticated using (is_active);
drop policy if exists "Read active bus services" on public.bus_services;
create policy "Read active bus services" on public.bus_services for select to anon, authenticated using (is_active);
drop policy if exists "Admins manage bus routes" on public.bus_routes;
create policy "Admins manage bus routes" on public.bus_routes for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists "Admins manage bus services" on public.bus_services;
create policy "Admins manage bus services" on public.bus_services for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Fares and times from gojatra.com (updated 31 August 2026). They are not confirmed by the companies.
-- Most were collected before the fare rise of 22 September 2026, so real fares can be higher.
insert into public.bus_routes (town_a, town_b, duration_minutes) values
  ('dhaka', 'sylhet', 375),
  ('chattogram', 'sylhet', 480),
  ('dhaka', 'chattogram', 310),
  ('dhaka', 'coxsbazar', 583),
  ('chattogram', 'coxsbazar', 272),
  ('coxsbazar', 'sylhet', null),
  ('dhaka', 'rajshahi', 388),
  ('dhaka', 'khulna', 488),
  ('dhaka', 'rangpur', 501),
  ('barishal', 'dhaka', 463),
  ('bogura', 'dhaka', 336),
  ('dhaka', 'jashore', 434),
  ('dhaka', 'dinajpur', 568),
  ('dhaka', 'mymensingh', 214),
  ('cumilla', 'dhaka', 163),
  ('chattogram', 'khulna', 661),
  ('chattogram', 'rangpur', 725),
  ('rajshahi', 'sylhet', null),
  ('rangpur', 'sylhet', null),
  ('bandarban', 'chattogram', 161),
  ('chattogram', 'rangamati', 158),
  ('chattogram', 'khagrachhari', 234),
  ('bandarban', 'dhaka', 471),
  ('dhaka', 'rangamati', 472),
  ('dhaka', 'khagrachhari', 434)
on conflict do nothing;

-- Only fills routes that have no companies yet, so your own changes stay.
insert into public.bus_services
  (route_id, company, nonac_fare, nonac_fare_max, ac_fare, ac_fare_max, first_a, last_a, first_b, last_b, counters, needs_check)
select r.id, s.company, s.nonac_fare::integer, s.nonac_fare_max::integer, s.ac_fare::integer, s.ac_fare_max::integer,
  s.first_a::time, s.last_a::time, s.first_b::time, s.last_b::time, s.counters, s.needs_check
from (values
  ('dhaka', 'sylhet', 'Ena Transport', 760, null, 1500, 1600, '05:30', '23:55', '17:10', '23:55', 'Dhaka: Mohakhali 01619-737650, Airport 01760-737652, Abdullahpur 01869-802729. AC service: 01761-901011. Sylhet: Kadamtoli 01760-079987, Humayun Rashid Chattar 01958-135202, Dargah Gate 01611-950750.', false),
  ('dhaka', 'sylhet', 'Hanif Enterprise', 750, 790, null, null, '05:00', '23:50', '16:30', '23:30', null, false),
  ('dhaka', 'sylhet', 'Unique Service', 680, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'sylhet', 'Shyamoli Paribahan', 680, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'sylhet', 'Al Mobaraka', 680, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'sylhet', 'Mamun', 680, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'sylhet', 'RP Elegance', 680, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'sylhet', 'Green Line', 680, null, 1500, null, null, null, null, null, null, false),
  ('dhaka', 'sylhet', 'Saintmartin', 680, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'sylhet', 'London Express', 680, null, 1400, null, null, null, null, null, null, false),
  ('dhaka', 'sylhet', 'Golden Line', 680, null, null, null, null, null, null, null, null, false),
  ('chattogram', 'sylhet', 'Ena Transport', 700, 1000, null, null, null, null, null, null, null, true),
  ('chattogram', 'sylhet', 'Mamun', 700, 1000, null, null, null, null, null, null, null, true),
  ('chattogram', 'sylhet', 'BRTC', 600, 1000, null, null, null, null, null, null, null, true),
  ('chattogram', 'sylhet', 'Saudia', 700, 1000, 1200, null, null, null, null, null, null, true),
  ('chattogram', 'sylhet', 'Romar', 550, 1000, null, null, null, null, null, null, null, true),
  ('chattogram', 'sylhet', 'Green Line', null, null, 1200, null, null, null, null, null, null, false),
  ('chattogram', 'sylhet', 'London Express', null, null, 1100, null, null, null, null, null, null, false),
  ('dhaka', 'chattogram', 'Hanif Enterprise', 700, null, 1400, null, '04:00', '23:30', '04:15', '23:45', null, false),
  ('dhaka', 'chattogram', 'Saudia', 700, null, 800, 1000, '00:00', '23:55', '10:30', '23:55', null, false),
  ('dhaka', 'chattogram', 'Shohagh Paribahan', null, null, 1600, null, '07:30', '23:30', '23:55', null, null, false),
  ('dhaka', 'chattogram', 'Ena Transport', 680, null, null, null, '00:30', '23:30', '06:00', '23:30', null, false),
  ('dhaka', 'chattogram', 'Shyamoli Paribahan', 700, null, 1200, null, '01:00', '23:00', null, null, null, false),
  ('dhaka', 'chattogram', 'Saintmartin', null, null, 1500, null, '08:00', '23:55', '14:00', '23:55', null, false),
  ('dhaka', 'chattogram', 'Royal Coach', 700, null, null, null, '23:00', '23:55', null, null, null, false),
  ('dhaka', 'chattogram', 'Aziz Travels', 700, null, 800, null, null, null, null, null, null, false),
  ('dhaka', 'chattogram', 'Baghdad Express', null, null, 850, 1100, null, null, null, null, null, false),
  ('dhaka', 'chattogram', 'Desh Travels', null, null, 1250, null, null, null, null, null, null, false),
  ('dhaka', 'chattogram', 'Eagle Paribahan', 700, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'chattogram', 'Green Line', null, null, 1600, null, null, null, null, null, null, false),
  ('dhaka', 'chattogram', 'London Express', null, null, 1250, 1300, null, null, null, null, null, false),
  ('dhaka', 'chattogram', 'Rajib Special', 700, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'chattogram', 'Relax Transport', null, null, 1000, null, null, null, null, null, null, false),
  ('dhaka', 'chattogram', 'S Alam', 700, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'chattogram', 'Shahi', 700, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'chattogram', 'TR Travels', 700, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'chattogram', 'Tuba Line', 700, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'chattogram', 'Unique Service', 700, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'chattogram', 'Year 71', 700, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'coxsbazar', 'Hanif Enterprise', 1100, null, 1400, 2000, '06:45', '22:00', '21:45', null, null, false),
  ('dhaka', 'coxsbazar', 'Saudia', 1100, null, 1500, null, '06:00', '23:00', '20:00', '22:15', null, false),
  ('dhaka', 'coxsbazar', 'Ena Transport', 1100, null, 1300, 2000, '19:30', '22:20', '19:15', '23:00', null, false),
  ('dhaka', 'coxsbazar', 'Saintmartin', 1100, null, 1300, 2000, '19:30', '23:30', '21:45', '22:00', null, false),
  ('dhaka', 'coxsbazar', 'Royal', 1100, null, 1600, 1700, '21:00', '23:30', '21:00', '23:30', null, false),
  ('dhaka', 'coxsbazar', 'Desh Travels', 1100, null, 1800, null, null, null, null, null, null, false),
  ('dhaka', 'coxsbazar', 'Tuba Line', 1100, null, 1800, null, null, null, null, null, null, false),
  ('dhaka', 'coxsbazar', 'Unique Service', 1100, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'coxsbazar', 'Shyamoli Paribahan', 1100, null, 1200, 2000, null, null, null, null, null, false),
  ('dhaka', 'coxsbazar', 'Year 71', 1100, null, 1600, null, null, null, null, null, null, false),
  ('dhaka', 'coxsbazar', 'TR Travels', 1100, null, 1400, 2000, null, null, null, null, null, false),
  ('dhaka', 'coxsbazar', 'Eagle Paribahan', 1100, null, 1600, null, null, null, null, null, null, false),
  ('dhaka', 'coxsbazar', 'SI', 1100, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'coxsbazar', 'Econo', 1100, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'coxsbazar', 'S Alam', 900, 1100, null, null, null, null, null, null, null, false),
  ('dhaka', 'coxsbazar', 'Green Line', null, null, 2200, 2700, '21:50', '23:20', null, null, null, false),
  ('dhaka', 'coxsbazar', 'Shohagh Paribahan', null, null, 1800, null, null, null, null, null, null, false),
  ('dhaka', 'coxsbazar', 'Silk Line', null, null, 1400, 1500, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'S Alam', 350, null, null, null, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'Star Line', 350, null, null, null, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'Econo', 350, null, null, null, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'Relax Transport', 350, null, 2000, null, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'Saudia', 350, null, null, null, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'Shanti Paribahan', 720, null, null, null, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'Shadhin Travels', 500, null, null, null, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'Desh Travels', 350, null, 1000, null, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'Saintmartin', 350, null, 1400, null, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'Marsa', 350, null, null, null, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'Shohagh Paribahan', null, null, 700, 800, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'Grambangla', 350, null, null, null, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'TR Travels', null, null, 1000, null, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'Silk Line', null, null, 1000, null, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'Shyamoli Paribahan', 800, null, null, null, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'Heritage Travels', null, null, 1200, null, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'Khadiza VIP', null, null, 1400, null, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'President Travels', null, null, 2200, null, null, null, null, null, null, false),
  ('chattogram', 'coxsbazar', 'Jeddah Express', null, null, 1800, null, null, null, null, null, null, false),
  ('coxsbazar', 'sylhet', 'Saudia', 1200, null, null, null, null, null, null, null, null, false),
  ('coxsbazar', 'sylhet', 'Green Line', null, null, 1700, null, null, null, null, null, null, false),
  ('dhaka', 'rajshahi', 'Desh Travels', 720, null, 1200, null, null, null, null, null, null, false),
  ('dhaka', 'rajshahi', 'Hanif Enterprise', 720, null, null, null, '17:45', null, null, null, null, false),
  ('dhaka', 'rajshahi', 'Shyamoli Paribahan', 720, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'rajshahi', 'Tuhin Elite', 720, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'rajshahi', 'Grameen Travels', 720, null, 1200, null, null, null, null, null, null, false),
  ('dhaka', 'rajshahi', 'National Travels', 720, null, 1200, null, null, null, null, null, null, false),
  ('dhaka', 'rajshahi', 'Akota', 720, null, 1200, null, '06:00', '23:55', null, null, null, false),
  ('dhaka', 'rajshahi', 'Ena Transport', 720, null, 1200, null, null, null, null, null, null, false),
  ('dhaka', 'khulna', 'Saudia', 700, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'khulna', 'Kotalipara Starline', null, null, 800, null, null, null, null, null, null, false),
  ('dhaka', 'khulna', 'Shohagh Paribahan', 700, null, null, null, '20:30', null, null, null, null, false),
  ('dhaka', 'khulna', 'Hanif Enterprise', 700, null, 1200, null, '07:00', '23:15', '13:00', '22:15', null, false),
  ('dhaka', 'khulna', 'Tungipara Express', 700, null, 800, 1000, '04:45', '23:55', '12:30', '22:45', null, false),
  ('dhaka', 'khulna', 'Kanak', 700, null, null, null, '07:00', '20:30', '20:30', null, null, false),
  ('dhaka', 'khulna', 'Saintmartin', null, null, 1300, null, '07:45', '22:30', null, null, null, false),
  ('dhaka', 'khulna', 'Emad', 700, null, 850, null, '04:45', '23:45', '13:45', '22:15', null, false),
  ('dhaka', 'khulna', 'Diganta', 700, null, null, null, '07:30', '21:30', null, null, null, false),
  ('dhaka', 'rangpur', 'Nabil', 850, null, 1200, null, '07:00', '23:55', '20:30', '23:55', null, false),
  ('dhaka', 'rangpur', 'Haque', 800, 850, null, null, '08:45', '22:00', '08:45', '22:00', null, false),
  ('dhaka', 'rangpur', 'S.R Travels', 850, null, 1100, 1500, '07:00', '23:45', '20:45', '23:45', null, false),
  ('dhaka', 'rangpur', 'Agomony', 850, null, 1500, null, '10:00', '23:00', '22:00', '23:00', null, false),
  ('dhaka', 'rangpur', 'Ena Transport', 800, 850, 1000, 1200, '01:00', '23:00', '19:00', '23:00', null, false),
  ('dhaka', 'rangpur', 'Hanif Enterprise', 850, null, 1200, null, '06:30', '23:30', '23:00', null, null, false),
  ('dhaka', 'rangpur', 'Manik', null, null, 1200, null, '08:30', '21:30', '08:30', '21:30', null, false),
  ('dhaka', 'rangpur', 'Dipjol', 850, null, 700, 1000, '07:00', '22:00', '17:00', '23:05', null, true),
  ('dhaka', 'rangpur', 'Barkat', null, null, 1200, null, '20:30', '21:00', '20:30', '21:00', null, false),
  ('dhaka', 'rangpur', 'Khaja', 850, null, null, null, '07:45', '21:30', '07:45', '21:30', null, false),
  ('dhaka', 'rangpur', 'Shyamoli Paribahan', null, null, 1000, null, null, null, null, null, null, false),
  ('dhaka', 'rangpur', 'Bablu', 850, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'rangpur', 'Shah Ali', 700, null, 1400, 1800, null, null, null, null, null, false),
  ('barishal', 'dhaka', 'Hanif Enterprise', 600, null, null, null, '19:00', '19:30', '07:30', '22:45', null, false),
  ('barishal', 'dhaka', 'Diganta', 600, null, 1000, null, null, null, null, null, null, false),
  ('barishal', 'dhaka', 'Sakura', 450, 600, 1000, null, null, null, null, null, null, false),
  ('barishal', 'dhaka', 'Sarbic', 600, null, 1000, null, null, null, null, null, null, false),
  ('barishal', 'dhaka', 'Eagle Paribahan', 600, null, null, null, null, null, null, null, null, false),
  ('barishal', 'dhaka', 'Ranga Porvat', 600, null, null, null, null, null, null, null, null, false),
  ('barishal', 'dhaka', 'Ahmed', 600, null, null, null, null, null, null, null, null, false),
  ('barishal', 'dhaka', 'Surjomukhi', 600, null, null, null, null, null, null, null, null, false),
  ('barishal', 'dhaka', 'MM', 600, null, null, null, null, null, null, null, null, false),
  ('barishal', 'dhaka', 'Surovi', null, null, 1000, null, null, null, null, null, null, false),
  ('barishal', 'dhaka', 'Green Line', null, null, 1000, null, null, null, null, null, null, false),
  ('bogura', 'dhaka', 'Nabil', 570, null, 1300, null, null, null, '07:45', '23:55', null, false),
  ('bogura', 'dhaka', 'Haque', 470, null, null, null, null, null, '08:45', '22:00', null, false),
  ('bogura', 'dhaka', 'Akota', 550, null, 700, 1300, null, null, '06:00', '23:55', null, false),
  ('bogura', 'dhaka', 'S.R Travels', 550, null, 900, 1300, '06:30', '23:50', '06:45', '23:55', null, false),
  ('bogura', 'dhaka', 'Hanif Enterprise', 550, null, 1000, null, '10:15', '23:55', '06:30', '23:30', null, false),
  ('bogura', 'dhaka', 'Agomony', null, null, 900, 1300, null, null, '10:00', '22:30', null, false),
  ('bogura', 'dhaka', 'Ena Transport', 550, null, null, null, null, null, '06:30', '23:00', null, false),
  ('bogura', 'dhaka', 'Manik', 550, null, 1000, 1300, '07:30', '23:55', '08:00', '23:55', null, false),
  ('bogura', 'dhaka', 'Alhamra', null, null, 1000, null, null, null, '07:15', '23:00', null, false),
  ('bogura', 'dhaka', 'Dipjol', 550, null, null, null, null, null, '07:00', '22:00', null, false),
  ('bogura', 'dhaka', 'Orin', 550, null, null, null, null, null, '07:30', '23:30', null, false),
  ('bogura', 'dhaka', 'Unity', 550, null, null, null, null, null, '06:20', '20:20', null, false),
  ('bogura', 'dhaka', 'Shah Ali', null, null, 1600, null, null, null, '08:30', '21:45', null, false),
  ('bogura', 'dhaka', 'Shah Fateh Ali', 550, null, null, null, null, null, null, null, null, false),
  ('bogura', 'dhaka', 'Shyamoli Paribahan', 550, null, 1100, null, null, null, null, null, null, false),
  ('dhaka', 'jashore', 'Shohagh Paribahan', 650, null, 1300, 1400, '06:30', '22:30', '16:30', '22:30', null, false),
  ('dhaka', 'jashore', 'Hanif Enterprise', 650, null, null, null, '07:00', '23:30', '06:00', '12:30', null, false),
  ('dhaka', 'jashore', 'Royal', null, null, 1400, null, '21:45', '23:00', null, null, null, false),
  ('dhaka', 'jashore', 'Saintmartin', null, null, 1400, null, '07:30', '22:00', '08:00', '22:00', null, false),
  ('dhaka', 'jashore', 'SP Golden Line', 650, null, 800, null, '06:25', '23:00', '09:15', '23:00', null, false),
  ('dhaka', 'jashore', 'Diganta', 650, null, null, null, '07:30', '23:00', null, null, null, false),
  ('dhaka', 'jashore', 'M.R Enterprise', null, null, 1800, null, '06:45', '21:45', '09:00', '23:05', null, false),
  ('dhaka', 'jashore', 'Desh Travels', 650, null, 1400, null, null, null, null, null, null, false),
  ('dhaka', 'jashore', 'K Line', 650, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'jashore', 'Soukhin', 650, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'jashore', 'Bangladesh', 650, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'jashore', 'Eagle Paribahan', 650, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'jashore', 'Mamun', 650, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'jashore', 'Green Line', null, null, 1400, null, null, null, null, null, null, false),
  ('dhaka', 'jashore', 'Tungipara Express', null, null, 800, null, null, null, null, null, null, false),
  ('dhaka', 'dinajpur', 'Nabil', 950, null, 1500, null, '07:30', '23:30', '07:30', '23:00', null, false),
  ('dhaka', 'dinajpur', 'Haque', 950, null, null, null, '21:45', null, '06:30', null, null, false),
  ('dhaka', 'dinajpur', 'S.R Travels', 950, null, 1500, null, '07:00', '22:40', '08:45', '21:30', null, false),
  ('dhaka', 'dinajpur', 'Hanif Enterprise', 950, null, 1500, null, '07:00', '23:30', '06:30', '22:30', null, false),
  ('dhaka', 'dinajpur', 'Shyamoli Paribahan', 950, null, 1500, null, null, null, null, null, null, false),
  ('dhaka', 'dinajpur', 'Bablu', 950, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'dinajpur', 'Rozina', 950, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'mymensingh', 'Ena Transport', 220, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'mymensingh', 'Shoukhin Express', 220, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'mymensingh', 'Shamim Enterprise', 220, null, null, null, null, null, null, null, null, false),
  ('cumilla', 'dhaka', 'Royal Coach', 250, null, 350, null, null, null, null, null, null, false),
  ('cumilla', 'dhaka', 'Grameen Travels', 350, null, null, null, null, null, null, null, null, false),
  ('cumilla', 'dhaka', 'Prince Transport', null, null, 300, null, null, null, null, null, null, false),
  ('chattogram', 'khulna', 'Unique Service', 1200, null, null, null, null, null, null, null, null, false),
  ('chattogram', 'khulna', 'Imperial Express', null, null, 1600, null, null, null, null, null, null, false),
  ('chattogram', 'khulna', 'Hanif Enterprise', 1200, null, null, null, null, null, null, null, null, false),
  ('chattogram', 'khulna', 'Saudia', 1200, null, null, null, null, null, null, null, null, false),
  ('chattogram', 'khulna', 'Eagle Paribahan', 1200, null, null, null, null, null, null, null, null, false),
  ('chattogram', 'rangpur', 'Hanif Enterprise', 1300, null, null, null, null, null, null, null, null, false),
  ('chattogram', 'rangpur', 'TR Travels', 1300, null, null, null, null, null, null, null, null, false),
  ('rajshahi', 'sylhet', 'Hanif Enterprise', 1200, null, null, null, null, null, null, null, null, false),
  ('rajshahi', 'sylhet', 'Shyamoli Paribahan', 1100, null, null, null, null, null, null, null, null, false),
  ('rajshahi', 'sylhet', 'Vai Vai', 1100, null, null, null, null, null, null, null, null, false),
  ('rajshahi', 'sylhet', 'RP Elegance', 1100, null, null, null, null, null, null, null, null, false),
  ('rangpur', 'sylhet', 'Shyamoli Paribahan', 1400, null, null, null, null, null, '17:00', null, null, false),
  ('bandarban', 'chattogram', 'Purobi', 110, null, null, null, null, null, null, null, null, false),
  ('bandarban', 'chattogram', 'Purbani', 110, null, null, null, null, null, null, null, null, false),
  ('chattogram', 'rangamati', 'Paharika', 120, null, null, null, null, null, null, null, null, false),
  ('chattogram', 'khagrachhari', 'Shanti Paribahan', 190, null, 350, null, null, null, null, null, null, false),
  ('chattogram', 'khagrachhari', 'BRTC', 190, null, null, null, null, null, null, null, null, false),
  ('bandarban', 'dhaka', 'Hanif Enterprise', null, null, 1800, null, null, null, '07:30', '23:00', null, false),
  ('bandarban', 'dhaka', 'Saudia', 900, null, 1400, null, null, null, '22:15', '22:30', null, false),
  ('bandarban', 'dhaka', 'Saintmartin', null, null, 1800, null, null, null, '08:15', '23:55', null, false),
  ('bandarban', 'dhaka', 'Unique Service', 900, null, null, null, null, null, null, null, null, false),
  ('bandarban', 'dhaka', 'Desh Travels', 900, null, 1800, null, null, null, null, null, null, false),
  ('bandarban', 'dhaka', 'S Alam', 900, null, null, null, null, null, null, null, null, false),
  ('bandarban', 'dhaka', 'Shyamoli Paribahan', 900, null, 1800, null, null, null, null, null, null, false),
  ('bandarban', 'dhaka', 'Eagle Paribahan', 900, null, null, null, null, null, null, null, null, false),
  ('bandarban', 'dhaka', 'Dolphin', 900, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'rangamati', 'Hanif Enterprise', 900, null, null, null, '07:00', '19:30', null, null, null, false),
  ('dhaka', 'rangamati', 'Saintmartin', null, null, 1800, null, '08:00', '23:55', '09:15', '20:30', null, false),
  ('dhaka', 'rangamati', 'Unique Service', 900, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'rangamati', 'S Alam', 900, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'rangamati', 'Shyamoli Paribahan', 900, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'khagrachhari', 'Hanif Enterprise', 620, null, 1400, null, '21:45', '22:45', '21:30', null, null, false),
  ('dhaka', 'khagrachhari', 'Green Line', null, null, 1400, null, '22:05', null, null, null, null, false),
  ('dhaka', 'khagrachhari', 'Year 71', 620, null, null, null, '21:00', null, null, null, null, false),
  ('dhaka', 'khagrachhari', 'Saintmartin', null, null, 1400, null, '08:30', '23:45', '21:20', null, null, false),
  ('dhaka', 'khagrachhari', 'Soniya Shanti', 620, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'khagrachhari', 'S Alam', 620, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'khagrachhari', 'Shyamoli Paribahan', 620, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'khagrachhari', 'Shanti Paribahan', 620, null, 900, 1000, null, null, null, null, null, false),
  ('dhaka', 'khagrachhari', 'Econo', 620, null, null, null, null, null, null, null, null, false),
  ('dhaka', 'khagrachhari', 'Eagle Paribahan', 620, null, 850, null, null, null, null, null, null, false)
) as s (town_a, town_b, company, nonac_fare, nonac_fare_max, ac_fare, ac_fare_max, first_a, last_a, first_b, last_b, counters, needs_check)
join public.bus_routes r on r.town_a = s.town_a and r.town_b = s.town_b
where not exists (select 1 from public.bus_services b where b.route_id = r.id);

-- These buses go to the destination itself, not to the main town of its district.
insert into public.transport_options (destination_id, mode, operator, origin, style, fare_bdt, duration_minutes)
select d.id, 'bus', s.operator, 'Dhaka', s.style, s.fare, s.minutes
from (values
  ('kuakata', 'Sakura', 'budget', 850, 602), ('kuakata', 'Kuakata Paribahan', 'budget', 850, 602), ('kuakata', 'Hanif Enterprise', 'budget', 850, 602),
  ('sreemangal', 'Ena Transport', 'budget', 580, 287), ('sreemangal', 'Hanif Enterprise', 'budget', 570, 287), ('sreemangal', 'Shyamoli Paribahan', 'budget', 580, 287)
) as s (slug, operator, style, fare, minutes)
join public.destinations d on d.slug = s.slug
where not exists (
  select 1 from public.transport_options t
  where t.destination_id = d.id and t.mode = 'bus' and t.operator = s.operator and t.origin = 'Dhaka'
);

-- The company fares replace the general bus fares that 18_precise_budgets.sql added. Fares you changed stay.
delete from public.city_links c
using (values
  ('dhaka', 'khagrachhari', 900, 1500), ('dhaka', 'khagrachhari', 620, 850), ('dhaka', 'bandarban', 1150, 1800),
  ('dhaka', 'bandarban', 700, 1000), ('dhaka', 'rangamati', 1200, 1800), ('dhaka', 'rangamati', 620, 900),
  ('dhaka', 'coxsbazar', 1600, 2250), ('dhaka', 'coxsbazar', 900, 1233), ('dhaka', 'sylhet', 1200, 1400), ('dhaka', 'sylhet', 624, 796)
) as o (town_a, town_b, low, high)
where c.mode = 'bus' and c.town_a = o.town_a and c.town_b = o.town_b and c.fare_bdt = o.low and c.fare_max_bdt = o.high
  and c.operator is null and c.checked_on is null and c.duration_minutes is null and c.departures_a is null and c.departures_b is null;

commit;

-- Makes the changes available to the website immediately.
notify pgrst, 'reload schema';

select count(*) || ' bus companies on ' || count(distinct route_id) || ' routes are ready' as result from public.bus_services;
