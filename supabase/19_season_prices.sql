-- Room prices that change with the season, holidays and weekends.
-- Run after 18_precise_budgets.sql. Safe to run more than once. It deletes nothing.

begin;

create table if not exists public.price_rules (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 60),
  -- Empty means every destination.
  destination_id bigint references public.destinations (id) on delete cascade,
  -- 'dates' has a first and a last night. 'weekend' is for Thursday and Friday nights.
  kind text not null check (kind in ('dates', 'weekend')),
  first_day date,
  last_day date,
  every_year boolean not null default false,
  -- How much more (or less, when negative) a room costs than on an ordinary night.
  percent integer not null check (percent between -90 and 300),
  is_active boolean not null default true,
  checked_on date,
  constraint price_rules_days check (
    (kind = 'weekend' and first_day is null and last_day is null and not every_year)
    or (kind = 'dates' and first_day is not null and last_day is not null and last_day >= first_day and last_day - first_day < 365)
  )
);
create index if not exists price_rules_destination_idx on public.price_rules (destination_id);

revoke all on public.price_rules from anon, authenticated;
grant select on public.price_rules to anon, authenticated;
grant insert, update, delete on public.price_rules to authenticated;
alter table public.price_rules enable row level security;

drop policy if exists "Read active price rules" on public.price_rules;
create policy "Read active price rules" on public.price_rules for select to anon, authenticated using (is_active);
drop policy if exists "Admins manage price rules" on public.price_rules;
create policy "Admins manage price rules" on public.price_rules for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- First rules, only added while there are none. The percentages are estimates until an admin checks them.
-- The Eid dates are the bank holidays announced for 2027, and depend on the moon.
insert into public.price_rules (name, destination_id, kind, first_day, last_day, every_year, percent)
select r.name, d.id, r.kind, r.first_day::date, r.last_day::date, r.every_year, r.percent
from (values
  ('Weekend', null, 'weekend', null, null, false, 15),
  ('Eid-ul-Fitr', null, 'dates', '2027-03-08', '2027-03-12', false, 30),
  ('Eid-ul-Azha', null, 'dates', '2027-05-15', '2027-05-20', false, 30),
  ('Winter peak', 'coxs-bazar', 'dates', '2026-12-15', '2027-01-31', true, 30),
  ('Winter peak', 'saint-martins-island', 'dates', '2026-12-15', '2027-01-31', true, 30),
  ('Winter peak', 'kuakata', 'dates', '2026-12-15', '2027-01-31', true, 30),
  ('Winter peak', 'sajek-valley', 'dates', '2026-12-15', '2027-01-31', true, 30),
  ('Off season', 'coxs-bazar', 'dates', '2026-07-01', '2026-10-31', true, -30),
  ('Off season', 'kuakata', 'dates', '2026-07-01', '2026-10-31', true, -30)
) as r (name, slug, kind, first_day, last_day, every_year, percent)
left join public.destinations d on d.slug = r.slug
where (r.slug is null or d.id is not null) and not exists (select 1 from public.price_rules);

commit;

-- Makes the changes available to the website immediately.
notify pgrst, 'reload schema';

select 'Season and weekend prices are ready' as result;
