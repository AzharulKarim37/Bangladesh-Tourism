-- Contact numbers and cancelling for booking requests.
-- Run after 05_stories.sql. Safe to run again.

begin;

alter table public.accommodation_bookings add column if not exists contact_phone text;
alter table public.transport_bookings add column if not exists contact_phone text;

alter table public.accommodation_bookings drop constraint if exists accommodation_bookings_phone_check;
alter table public.accommodation_bookings add constraint accommodation_bookings_phone_check
  check (contact_phone ~ '^[+]?[0-9 -]{6,20}$');
alter table public.transport_bookings drop constraint if exists transport_bookings_phone_check;
alter table public.transport_bookings add constraint transport_bookings_phone_check
  check (contact_phone ~ '^[+]?[0-9 -]{6,20}$');

grant insert (contact_phone) on public.accommodation_bookings, public.transport_bookings to authenticated;

-- Users cannot edit bookings. This is the one change they may make: cancelling their own.
create or replace function public.cancel_booking(kind text, booking_id bigint) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_active() then
    raise exception 'Please log in first' using errcode = 'insufficient_privilege';
  end if;
  if kind = 'stay' then
    update public.accommodation_bookings set status = 'cancelled'
      where id = booking_id and user_id = auth.uid()
        and status in ('pending', 'confirmed') and check_in >= current_date;
  elsif kind = 'transport' then
    update public.transport_bookings set status = 'cancelled'
      where id = booking_id and user_id = auth.uid()
        and status in ('pending', 'confirmed') and travel_date >= current_date;
  else
    raise exception 'Unknown booking type' using errcode = 'invalid_parameter_value';
  end if;
  return found;
end;
$$;

revoke execute on function public.cancel_booking(text, bigint) from public, anon;
grant execute on function public.cancel_booking(text, bigint) to authenticated;

commit;

select 'Bookings are ready' as result;
