-- A timed schedule, useful details and your own prices for trip plans.
-- Run after 24_questions.sql. Safe to run more than once. Existing trips are kept.

begin;

alter table public.itineraries add column if not exists plan_intro text check (char_length(plan_intro) <= 2000);
alter table public.itineraries add column if not exists plan_bring text check (char_length(plan_bring) <= 2000);
alter table public.itineraries add column if not exists plan_notes text check (char_length(plan_notes) <= 2000);
alter table public.itineraries add column if not exists budget_note text check (char_length(budget_note) <= 500);
-- Prices for the whole group that replace the estimate, such as {"rooms": 6000}. Lines that are left out stay estimates.
alter table public.itineraries add column if not exists own_costs jsonb check (jsonb_typeof(own_costs) = 'object');

create table if not exists public.itinerary_entries (
  id bigint generated always as identity primary key,
  itinerary_id bigint not null references public.itineraries (id) on delete cascade,
  day_number integer not null check (day_number between 1 and 60),
  start_time time,
  kind text not null check (kind in ('travel', 'local', 'sight', 'activity', 'food', 'stay', 'other')),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  details text check (char_length(details) <= 1000),
  cost_bdt integer check (cost_bdt between 0 and 10000000), -- for the whole group
  link text check (char_length(link) <= 500 and link ~ '^https?://')
);
create index if not exists itinerary_entries_trip_idx on public.itinerary_entries (itinerary_id, day_number);

revoke all on public.itinerary_entries from anon, authenticated;
grant select, insert, update, delete on public.itinerary_entries to authenticated;
alter table public.itinerary_entries enable row level security;
drop policy if exists "Entries of own itineraries" on public.itinerary_entries;
create policy "Entries of own itineraries" on public.itinerary_entries for all to authenticated
  using (exists (select 1 from public.itineraries i where i.id = itinerary_id and i.user_id = (select auth.uid())) and (select private.is_active()))
  with check (exists (select 1 from public.itineraries i where i.id = itinerary_id and i.user_id = (select auth.uid())) and (select private.is_active()));

-- Everything a reader may see of a trip. It never contains whose trip it is.
create or replace function private.trip_copy(trip_id bigint) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'title', i.title, 'start_date', i.start_date, 'start_point', i.start_point, 'days', i.days, 'travelers', i.travelers,
    'transport_mode', i.transport_mode, 'accommodation_type', i.accommodation_type, 'travel_style', i.travel_style,
    'plan_intro', i.plan_intro, 'plan_bring', i.plan_bring, 'plan_notes', i.plan_notes,
    'budget_note', i.budget_note, 'own_costs', i.own_costs,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id, 'day_number', t.day_number, 'position', t.position, 'note', t.note, 'destination_id', t.destination_id
      ))
      from public.itinerary_items t where t.itinerary_id = i.id
    ), '[]'::jsonb),
    'entries', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.id, 'day_number', e.day_number, 'start_time', e.start_time, 'kind', e.kind,
        'title', e.title, 'details', e.details, 'cost_bdt', e.cost_bdt, 'link', e.link
      ))
      from public.itinerary_entries e where e.itinerary_id = i.id
    ), '[]'::jsonb)
  )
  from public.itineraries i where i.id = trip_id;
$$;
revoke execute on function private.trip_copy(bigint) from public, anon, authenticated;

create or replace function public.shared_trip(token uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select private.trip_copy(i.id)
  from public.itineraries i
  join public.profiles p on p.id = i.user_id and p.is_active
  where i.share_token = token;
$$;
revoke execute on function public.shared_trip(uuid) from public;
grant execute on function public.shared_trip(uuid) to anon, authenticated;

create or replace function public.answer_question(p_question bigint, p_body text, p_trip bigint default null) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  copy jsonb;
begin
  if not private.is_admin() then
    raise exception 'Admins only' using errcode = 'insufficient_privilege';
  end if;
  if p_trip is not null then
    select private.trip_copy(i.id) into copy
    from public.itineraries i
    where i.id = p_trip and i.user_id = auth.uid()
      and exists (select 1 from public.itinerary_items t where t.itinerary_id = i.id);
    if copy is null then raise exception 'unusable_trip'; end if;
  end if;

  update public.questions set status = 'answered', user_unread = true, updated_at = now() where id = p_question;
  if not found then raise exception 'unknown_question'; end if;
  insert into public.question_messages (question_id, from_team, body, plan) values (p_question, true, p_body, copy);
end;
$$;
revoke execute on function public.answer_question(bigint, text, bigint) from public, anon;
grant execute on function public.answer_question(bigint, text, bigint) to authenticated;

commit;

-- Makes the changes available to the website immediately.
notify pgrst, 'reload schema';

select 'Detailed trip plans are ready' as result;
