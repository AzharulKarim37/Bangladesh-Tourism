-- Partner hotels: room types, prices and availability for each day, and booking on the website.
-- Run after 25_rich_plans.sql. Safe to run more than once. Existing hotels and bookings are kept, and sample hotels are hidden.

begin;

alter table public.accommodations add column if not exists is_partner boolean not null default false;
alter table public.accommodations add column if not exists instant_booking boolean not null default false; -- no admin has to confirm
alter table public.accommodations add column if not exists check_in_time time not null default '14:00';
alter table public.accommodations add column if not exists check_out_time time not null default '11:00';
alter table public.accommodations add column if not exists facilities text check (char_length(facilities) <= 1000);
alter table public.accommodations add column if not exists house_rules text check (char_length(house_rules) <= 2000);

create table if not exists public.stay_rooms (
  id bigint generated always as identity primary key,
  accommodation_id bigint not null references public.accommodations (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  description text check (char_length(description) <= 1000),
  beds text check (char_length(beds) <= 120),
  facilities text check (char_length(facilities) <= 1000),
  max_guests integer not null check (max_guests between 1 and 20),
  total_rooms integer not null check (total_rooms between 1 and 500),
  price_bdt integer not null check (price_bdt between 1 and 1000000),
  weekend_price_bdt integer check (weekend_price_bdt between 1 and 1000000), -- Thursday and Friday nights
  is_active boolean not null default true,
  unique (accommodation_id, name)
);

-- Days that differ from the ordinary price or number of rooms.
create table if not exists public.stay_room_days (
  room_id bigint not null references public.stay_rooms (id) on delete cascade,
  day date not null,
  open_rooms integer check (open_rooms between 0 and 500), -- null: all of them. 0: closed.
  price_bdt integer check (price_bdt between 1 and 1000000), -- null: the ordinary price
  primary key (room_id, day)
);

create table if not exists public.stay_photos (
  id bigint generated always as identity primary key,
  accommodation_id bigint not null references public.accommodations (id) on delete cascade,
  room_id bigint references public.stay_rooms (id) on delete set null,
  url text not null,
  alt_text text not null check (char_length(alt_text) between 1 and 200),
  credit text check (char_length(credit) <= 200)
);
create index if not exists stay_photos_stay_idx on public.stay_photos (accommodation_id);
create index if not exists stay_photos_room_idx on public.stay_photos (room_id);

alter table public.accommodation_bookings add column if not exists room_id bigint references public.stay_rooms (id);
alter table public.accommodation_bookings add column if not exists room_name text; -- as it was when booked
alter table public.accommodation_bookings add column if not exists night_prices jsonb; -- [{"day": "2027-01-10", "price": 3500}], for one room
alter table public.accommodation_bookings add column if not exists guest_name text check (char_length(guest_name) <= 120);
alter table public.accommodation_bookings add column if not exists guest_note text check (char_length(guest_note) <= 500);
create index if not exists accommodation_bookings_room_idx on public.accommodation_bookings (room_id, check_in);

-- ---------- Permissions ----------

revoke all on public.stay_rooms, public.stay_room_days, public.stay_photos from anon, authenticated;
grant select on public.stay_rooms, public.stay_photos to anon, authenticated;
grant select on public.stay_room_days to authenticated;
grant insert, update, delete on public.stay_rooms, public.stay_room_days, public.stay_photos to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['stay_rooms', 'stay_room_days', 'stay_photos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "Admin all" on public.%I', t);
    execute format('create policy "Admin all" on public.%I for all to authenticated
      using ((select private.is_admin())) with check ((select private.is_admin()))', t);
    if t <> 'stay_room_days' then
      execute format('drop policy if exists "Read with hotel" on public.%I', t);
      execute format('create policy "Read with hotel" on public.%I for select to anon, authenticated
        using (exists (select 1 from public.accommodations a where a.id = accommodation_id))', t);
    end if;
  end loop;
end;
$$;

-- Rooms are only booked with book_room(), which checks the price and the free rooms.
revoke insert on public.accommodation_bookings from authenticated;
revoke insert (accommodation_id, check_in, check_out, guests, rooms, contact_phone) on public.accommodation_bookings from authenticated;
drop trigger if exists price_booking on public.accommodation_bookings;

-- ---------- The price of a partner hotel is that of its cheapest room ----------

create or replace function private.partner_price() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.is_partner then
    new.price_per_night_bdt := coalesce(
      (select min(r.price_bdt) from public.stay_rooms r where r.accommodation_id = new.id and r.is_active), 0);
  end if;
  return new;
end;
$$;
drop trigger if exists partner_price on public.accommodations;
create trigger partner_price before insert or update on public.accommodations
  for each row execute function private.partner_price();

create or replace function private.room_price_changed() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.accommodations set is_partner = is_partner where id = coalesce(new.accommodation_id, old.accommodation_id);
  return null;
end;
$$;
drop trigger if exists room_price_changed on public.stay_rooms;
create trigger room_price_changed after insert or update or delete on public.stay_rooms
  for each row execute function private.room_price_changed();

-- ---------- Availability ----------

-- Each night from p_from until the morning of p_to: the price of one room, and how many are free.
-- Requests that wait for an answer keep their rooms.
create or replace function private.room_nights(p_room bigint, p_from date, p_to date)
returns table (day date, price integer, free integer)
language sql stable security definer set search_path = ''
as $$
  select n.day,
    coalesce(o.price_bdt, case when extract(dow from n.day) in (4, 5) then r.weekend_price_bdt end, r.price_bdt),
    greatest(0, least(coalesce(o.open_rooms, r.total_rooms), r.total_rooms) - coalesce((
      select sum(b.rooms) from public.accommodation_bookings b
      where b.room_id = r.id and b.status in ('pending', 'confirmed') and b.check_in <= n.day and b.check_out > n.day
    ), 0))::integer
  from public.stay_rooms r
  cross join (select p_from + g as day from generate_series(0, p_to - p_from - 1) g) n
  left join public.stay_room_days o on o.room_id = r.id and o.day = n.day
  where r.id = p_room
  order by n.day;
$$;
revoke execute on function private.room_nights(bigint, date, date) from public, anon, authenticated;

-- For the website: [{"room_id": 1, "day": "2027-01-10", "price": 3500, "free": 4}]. It never tells who booked.
-- p_stay: null for every partner hotel.
create or replace function public.room_availability(p_stay bigint, p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if p_from is null or p_to is null or p_to - p_from not between 1 and 62 then
    raise exception 'Choose 1 to 62 nights' using errcode = 'invalid_parameter_value';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('room_id', r.id, 'day', n.day, 'price', n.price, 'free', n.free))
    from public.stay_rooms r
    join public.accommodations a on a.id = r.accommodation_id
    join public.destinations d on d.id = a.destination_id
    cross join lateral private.room_nights(r.id, p_from, p_to) n
    where (p_stay is null or a.id = p_stay)
      and (private.is_admin() or (r.is_active and a.is_partner and a.is_active and d.is_published))
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.room_availability(bigint, date, date) from public;
grant execute on function public.room_availability(bigint, date, date) to anon, authenticated;

-- ---------- Booking ----------

-- p_total is what the user saw. Returns the status of the new booking.
create or replace function public.book_room(
  p_room bigint, p_check_in date, p_check_out date, p_rooms integer, p_guests integer,
  p_total integer, p_name text, p_phone text, p_note text default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  room record;
  nights jsonb;
  night_sum integer;
  least_free integer;
  today date := (now() at time zone 'Asia/Dhaka')::date;
  new_status public.booking_status;
begin
  if not private.is_active() then
    raise exception 'Please log in first' using errcode = 'insufficient_privilege';
  end if;
  if p_check_in is null or p_check_out is null or p_check_in < today or p_check_in > today + 365
    or p_check_out - p_check_in not between 1 and 30 then
    raise exception 'bad_dates';
  end if;

  -- The lock makes two people who book the same room type at once wait for each other.
  select r.*, a.id as stay_id, a.instant_booking into room
  from public.stay_rooms r
  join public.accommodations a on a.id = r.accommodation_id and a.is_partner and a.is_active
  join public.destinations d on d.id = a.destination_id and d.is_published
  where r.id = p_room and r.is_active
  for update of r;
  if not found then raise exception 'room_gone'; end if;
  if p_rooms is null or p_guests is null or p_rooms not between 1 and 20 or p_guests not between 1 and p_rooms * room.max_guests then
    raise exception 'too_many_guests';
  end if;
  if (select count(*) from public.accommodation_bookings where user_id = auth.uid() and status = 'pending') >= 5 then
    raise exception 'too_many_requests';
  end if;

  select jsonb_agg(jsonb_build_object('day', n.day, 'price', n.price)), sum(n.price), min(n.free)
    into nights, night_sum, least_free
    from private.room_nights(p_room, p_check_in, p_check_out) n;
  if least_free < p_rooms then raise exception 'room_full'; end if;
  if night_sum * p_rooms is distinct from p_total then raise exception 'price_changed'; end if;

  new_status := case when room.instant_booking then 'confirmed' else 'pending' end;
  insert into public.accommodation_bookings (
    user_id, accommodation_id, room_id, room_name, night_prices, check_in, check_out, guests, rooms, total_bdt, status,
    contact_phone, guest_name, guest_note
  ) values (
    auth.uid(), room.stay_id, p_room, room.name, nights, p_check_in, p_check_out, p_guests, p_rooms, p_total, new_status,
    p_phone, btrim(p_name), nullif(btrim(p_note), '')
  );
  return new_status;
end;
$$;
revoke execute on function public.book_room(bigint, date, date, integer, integer, integer, text, text, text) from public, anon;
grant execute on function public.book_room(bigint, date, date, integer, integer, integer, text, text, text) to authenticated;

-- A declined booking gave its rooms back, so they must still be free when an admin confirms it after all.
create or replace function private.rooms_still_free() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.room_id is not null and old.status in ('rejected', 'cancelled') and new.status in ('pending', 'confirmed') then
    perform 1 from public.stay_rooms where id = new.room_id for update;
    if (select min(n.free) from private.room_nights(new.room_id, new.check_in, new.check_out) n) < new.rooms then
      raise exception 'room_full';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists rooms_still_free on public.accommodation_bookings;
create trigger rooms_still_free before update on public.accommodation_bookings
  for each row execute function private.rooms_still_free();

-- Invented hotels are no longer shown. Bookings that were made for them stay visible to their users.
update public.accommodations set is_active = false where name like 'Sample %' and is_active;

commit;

-- Makes the changes available to the website immediately.
notify pgrst, 'reload schema';

select 'Partner hotels are ready, and ' || count(*) || ' sample hotels are hidden' as result
from public.accommodations where name like 'Sample %' and not is_active;
