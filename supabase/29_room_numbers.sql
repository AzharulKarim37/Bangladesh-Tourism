-- Room numbers: each type of room lists its rooms (501, 502, ...), and visitors choose exactly the ones they want.
-- Run after 28_hotel_desk.sql. Safe to run more than once. Hotels, rooms and bookings are kept.

begin;

-- Empty: this type of room has no numbers, and visitors only choose how many rooms.
alter table public.stay_rooms add column if not exists numbers text[] not null default '{}';

-- "501, 502" as a list.
create or replace function private.numbers_of(p_text text) returns text[]
language sql immutable set search_path = ''
as $$ select array_remove(regexp_split_to_array(upper(btrim(coalesce(p_text, ''))), '\s*,\s*'), ''); $$;

-- The rooms with a number that are booked between two days, without who booked them.
create or replace function private.numbers_taken(p_room bigint, p_from date, p_to date, p_except bigint)
returns table (number text, first_night date, leaves date)
language sql stable security definer set search_path = ''
as $$
  select n.number, b.check_in, b.leaves
  from (
    select id, room_numbers, check_in, least(check_out, coalesce((checked_out_at at time zone 'Asia/Dhaka')::date, check_out)) as leaves
    from public.accommodation_bookings
    where room_id = p_room and status in ('pending', 'confirmed') and no_show_at is null and room_numbers is not null
  ) b
  cross join lateral unnest(private.numbers_of(b.room_numbers)) n (number)
  where b.id is distinct from p_except and b.check_in < p_to and b.leaves > p_from and b.leaves > b.check_in;
$$;
revoke execute on function private.numbers_of(text), private.numbers_taken(bigint, date, date, bigint) from public, anon, authenticated;

-- ---------- The numbers of a type of room ----------

create or replace function private.check_numbers() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.numbers := coalesce((select array_agg(upper(btrim(n)) order by place) from unnest(new.numbers) with ordinality u (n, place)), '{}');
  if exists (select 1 from unnest(new.numbers) n where n !~ '^[A-Z0-9][A-Z0-9-]{0,9}$') or cardinality(new.numbers) > 500 then
    raise exception 'bad_number';
  end if;
  if (select count(distinct n) from unnest(new.numbers) n) <> cardinality(new.numbers)
    or exists (select 1 from public.stay_rooms r where r.accommodation_id = new.accommodation_id and r.id <> new.id and r.numbers && new.numbers) then
    raise exception 'number_twice';
  end if;
  if tg_op = 'UPDATE' and cardinality(new.numbers) > 0 and exists (
    select 1 from private.numbers_taken(new.id, (now() at time zone 'Asia/Dhaka')::date, 'infinity', null) t
    where t.number = any (old.numbers) and t.number <> all (new.numbers)
  ) then
    raise exception 'number_booked';
  end if;
  if cardinality(new.numbers) > 0 then new.total_rooms := cardinality(new.numbers); end if;
  return new;
end;
$$;
drop trigger if exists check_numbers on public.stay_rooms;
create trigger check_numbers before insert or update of numbers, total_rooms on public.stay_rooms
  for each row execute function private.check_numbers();

-- ---------- The numbers of a booking ----------

-- No room is given to two bookings for the same night. The lock makes two people who choose the same room wait for each other.
create or replace function private.room_numbers_free() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  known text[];
  wanted text[] := private.numbers_of(new.room_numbers);
begin
  if new.room_id is null or cardinality(wanted) = 0 or new.status not in ('pending', 'confirmed') or new.no_show_at is not null or new.checked_out_at is not null then
    return new;
  end if;
  select numbers into known from public.stay_rooms where id = new.room_id for update;
  if cardinality(known) = 0 then return new; end if; -- free text, as before

  if tg_op = 'INSERT' or new.room_numbers is distinct from old.room_numbers then
    if not wanted <@ known or (select count(distinct n) from unnest(wanted) n) <> cardinality(wanted) then raise exception 'number_unknown'; end if;
    new.room_numbers := array_to_string(wanted, ', ');
  end if;
  if cardinality(wanted) > new.rooms then raise exception 'numbers_missing'; end if;
  if exists (select 1 from private.numbers_taken(new.room_id, new.check_in, new.check_out, new.id) t where t.number = any (wanted)) then
    -- A booking that comes back after it was declined or missed: an admin chooses another number.
    if tg_op = 'UPDATE' and (old.status not in ('pending', 'confirmed') or old.no_show_at is not null) then
      new.room_numbers := null;
    else
      raise exception 'number_taken';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists room_numbers_free on public.accommodation_bookings;
create trigger room_numbers_free before insert or update of room_numbers, check_in, check_out, rooms, status, no_show_at on public.accommodation_bookings
  for each row execute function private.room_numbers_free();

-- For the website: [{"room_id": 1, "number": "501", "from": "2027-01-10", "to": "2027-01-12"}]. It never tells who booked.
create or replace function public.room_numbers_taken(p_stay bigint, p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if p_from is null or p_to is null or p_to - p_from not between 1 and 400 then
    raise exception 'Choose 1 to 400 nights' using errcode = 'invalid_parameter_value';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('room_id', r.id, 'number', t.number, 'from', greatest(t.first_night, p_from), 'to', least(t.leaves, p_to)))
    from public.stay_rooms r
    join public.accommodations a on a.id = r.accommodation_id
    join public.destinations d on d.id = a.destination_id
    cross join lateral private.numbers_taken(r.id, p_from, p_to, null) t
    where (p_stay is null or a.id = p_stay) and t.number = any (r.numbers)
      and (private.is_admin() or (r.is_active and a.is_partner and a.is_active and d.is_published))
  ), '[]'::jsonb);
end;
$$;

-- ---------- Booking, changing and desk, with numbers ----------

create or replace function public.book_room_numbers(
  p_room bigint, p_check_in date, p_check_out date, p_rooms integer, p_guests integer,
  p_total integer, p_name text, p_phone text, p_note text, p_numbers text
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  new_status text;
begin
  if cardinality(private.numbers_of(p_numbers)) is distinct from p_rooms then raise exception 'numbers_missing'; end if;
  new_status := public.book_room(p_room, p_check_in, p_check_out, p_rooms, p_guests, p_total, p_name, p_phone, p_note);
  update public.accommodation_bookings set room_numbers = p_numbers
    where id = currval(pg_get_serial_sequence('public.accommodation_bookings', 'id'));
  return new_status;
end;
$$;

create or replace function public.change_room_numbers(
  p_booking bigint, p_check_in date, p_check_out date, p_rooms integer, p_guests integer, p_total integer, p_numbers text
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if cardinality(private.numbers_of(p_numbers)) is distinct from p_rooms then raise exception 'numbers_missing'; end if;
  -- change_room() checks whose booking it is, and undoes everything when it is not allowed.
  update public.accommodation_bookings set room_numbers = null where id = p_booking and (user_id = auth.uid() or private.is_admin());
  perform public.change_room(p_booking, p_check_in, p_check_out, p_rooms, p_guests, p_total);
  update public.accommodation_bookings set room_numbers = p_numbers where id = p_booking;
end;
$$;

create or replace function public.book_at_desk_numbers(
  p_room bigint, p_check_in date, p_check_out date, p_rooms integer, p_guests integer, p_name text, p_phone text, p_note text, p_numbers text
) returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  new_id bigint;
begin
  if cardinality(private.numbers_of(p_numbers)) is distinct from p_rooms then raise exception 'numbers_missing'; end if;
  new_id := public.book_at_desk(p_room, p_check_in, p_check_out, p_rooms, p_guests, p_name, p_phone, p_note);
  update public.accommodation_bookings set room_numbers = p_numbers where id = new_id;
  return new_id;
end;
$$;

revoke execute on function public.room_numbers_taken(bigint, date, date),
  public.book_room_numbers(bigint, date, date, integer, integer, integer, text, text, text, text),
  public.change_room_numbers(bigint, date, date, integer, integer, integer, text),
  public.book_at_desk_numbers(bigint, date, date, integer, integer, text, text, text, text) from public, anon;
grant execute on function public.room_numbers_taken(bigint, date, date) to anon, authenticated;
grant execute on function public.book_room_numbers(bigint, date, date, integer, integer, integer, text, text, text, text),
  public.change_room_numbers(bigint, date, date, integer, integer, integer, text),
  public.book_at_desk_numbers(bigint, date, date, integer, integer, text, text, text, text) to authenticated;

commit;

-- Makes the changes available to the website immediately.
notify pgrst, 'reload schema';

select 'Room numbers are ready' as result;
