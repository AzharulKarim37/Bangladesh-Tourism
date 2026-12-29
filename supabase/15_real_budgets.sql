-- Real cost ranges for destinations, instead of low, medium and high.
-- Run after 14_share_trips.sql. Safe to run more than once.

begin;

-- daily_cost_bdt stays the lowest daily cost per person. Room prices are for one room per night.
alter table public.destinations
  add column if not exists daily_cost_max_bdt integer,
  add column if not exists room_min_bdt integer,
  add column if not exists room_max_bdt integer;

-- Existing places get the prices that the website used for their old level, until an admin enters real ones.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'destinations' and column_name = 'budget_level'
  ) then
    update public.destinations set
      room_min_bdt = coalesce(room_min_bdt, case budget_level::text when 'low' then 900 when 'medium' then 1800 else 3000 end),
      room_max_bdt = coalesce(room_max_bdt, case budget_level::text when 'low' then 1500 when 'medium' then 3000 else 5000 end);
    alter table public.destinations drop column budget_level;
  end if;
end;
$$;
drop type if exists public.budget_level;

update public.destinations set daily_cost_max_bdt = daily_cost_bdt where daily_cost_max_bdt is null;

alter table public.destinations
  alter column daily_cost_max_bdt set not null,
  alter column room_min_bdt set not null,
  alter column room_max_bdt set not null,
  drop constraint if exists destinations_daily_cost_range,
  drop constraint if exists destinations_room_range,
  add constraint destinations_daily_cost_range check (daily_cost_max_bdt >= daily_cost_bdt),
  add constraint destinations_room_range check (room_min_bdt >= 0 and room_max_bdt >= room_min_bdt);

commit;

-- Makes the new columns available to the website immediately.
notify pgrst, 'reload schema';

select 'Real budgets are ready' as result;
