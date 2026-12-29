-- Private links for sharing a trip plan.
-- Run after 13_visitor_photos.sql. Safe to run more than once. Existing trips stay private.

begin;

-- Set while a trip is shared. Removing it switches the link off.
alter table public.itineraries add column if not exists share_token uuid unique;

-- The only way to read someone else's trip: with its exact token. It never tells whose trip it is.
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

commit;

-- Makes the changes available to the website immediately.
notify pgrst, 'reload schema';

select 'Trip sharing is ready' as result;
