-- Hotel desk: long stays, cancellation and refunds, changed days, no-shows, room numbers, extra charges and desk bookings.
-- Run after 27_hotel_payments.sql. Safe to run more than once. Hotels, rooms, bookings and payments are kept.

begin;

-- The cancellation rule of a hotel. Null: the hotel decides each time.
alter table public.accommodations add column if not exists free_cancel_days integer check (free_cancel_days between 0 and 90);
alter table public.accommodations add column if not exists late_refund_percent integer check (late_refund_percent between 0 and 100);

-- Bookings could be at most 60 nights.
alter table public.accommodation_bookings drop constraint if exists accommodation_bookings_check;
alter table public.accommodation_bookings drop constraint if exists accommodation_bookings_nights_check;
alter table public.accommodation_bookings add constraint accommodation_bookings_nights_check check (check_out > check_in and check_out - check_in <= 365);

alter table public.accommodation_bookings add column if not exists free_cancel_days integer; -- as they were when booked
alter table public.accommodation_bookings add column if not exists late_refund_percent integer;
alter table public.accommodation_bookings add column if not exists cancel_reason text check (char_length(cancel_reason) <= 300);
alter table public.accommodation_bookings add column if not exists refund_percent integer check (refund_percent between 0 and 100); -- null: the hotel decides
alter table public.accommodation_bookings add column if not exists refund_bdt integer check (refund_bdt >= 0); -- what was given back
alter table public.accommodation_bookings add column if not exists refund_note text check (char_length(refund_note) <= 100);
alter table public.accommodation_bookings add column if not exists refunded_at timestamptz;
alter table public.accommodation_bookings add column if not exists no_show_at timestamptz;
alter table public.accommodation_bookings add column if not exists changed_at timestamptz;
alter table public.accommodation_bookings add column if not exists room_numbers text check (char_length(room_numbers) <= 100);
alter table public.accommodation_bookings add column if not exists walk_in boolean not null default false; -- made by an admin at the desk
grant update (room_numbers) on public.accommodation_bookings to authenticated; -- only admins have a policy for updates

-- Food, laundry and other things that a guest pays at check-out.
create table if not exists public.booking_extras (
  id bigint generated always as identity primary key,
  booking_id bigint not null references public.accommodation_bookings (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  amount_bdt integer not null check (amount_bdt between 1 and 1000000),
  created_at timestamptz not null default now()
);
create index if not exists booking_extras_booking_idx on public.booking_extras (booking_id);
revoke all on public.booking_extras from anon, authenticated;
grant select, insert, delete on public.booking_extras to authenticated;
alter table public.booking_extras enable row level security;
drop policy if exists "Admin all" on public.booking_extras;
create policy "Admin all" on public.booking_extras for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists "Read with booking" on public.booking_extras;
create policy "Read with booking" on public.booking_extras for select to authenticated
  using (exists (select 1 from public.accommodation_bookings b where b.id = booking_id));

-- The bill is closed once the second half was sent or paid.
create or replace function private.open_bill() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  b public.accommodation_bookings;
begin
  select * into b from public.accommodation_bookings where id = coalesce(new.booking_id, old.booking_id) for update;
  if b.id is not null and (b.status <> 'confirmed' or b.checked_out_at is not null or b.no_show_at is not null or exists (
    select 1 from public.booking_payments p where p.booking_id = b.id and p.part = 'rest' and p.status <> 'refused')) then
    raise exception 'bill_closed';
  end if;
  return coalesce(new, old);
end;
$$;
drop trigger if exists open_bill on public.booking_extras;
create trigger open_bill before insert or delete on public.booking_extras for each row execute function private.open_bill();

-- ---------- Free rooms ----------

-- Like before, but without no-shows, and p_except leaves out the booking that is being changed.
create or replace function private.room_nights_except(p_room bigint, p_from date, p_to date, p_except bigint)
returns table (day date, price integer, free integer)
language sql stable security definer set search_path = ''
as $$
  select n.day,
    coalesce(o.price_bdt, case when extract(dow from n.day) in (4, 5) then r.weekend_price_bdt end, r.price_bdt),
    greatest(0, least(coalesce(o.open_rooms, r.total_rooms), r.total_rooms) - coalesce((
      select sum(b.rooms) from public.accommodation_bookings b
      where b.room_id = r.id and b.id is distinct from p_except and b.status in ('pending', 'confirmed') and b.no_show_at is null
        and b.check_in <= n.day and b.check_out > n.day
        and (b.checked_out_at is null or (b.checked_out_at at time zone 'Asia/Dhaka')::date > n.day)
    ), 0))::integer
  from public.stay_rooms r
  cross join (select p_from + g as day from generate_series(0, p_to - p_from - 1) g) n
  left join public.stay_room_days o on o.room_id = r.id and o.day = n.day
  where r.id = p_room
  order by n.day;
$$;
create or replace function private.room_nights(p_room bigint, p_from date, p_to date)
returns table (day date, price integer, free integer)
language sql stable security definer set search_path = ''
as $$ select * from private.room_nights_except(p_room, p_from, p_to, null); $$;
revoke execute on function private.room_nights_except(bigint, date, date, bigint), private.room_nights(bigint, date, date) from public, anon, authenticated;

-- For the website: [{"room_id": 1, "day": "2027-01-10", "price": 3500, "free": 4}]. It never tells who booked.
-- p_stay: null for every partner hotel.
create or replace function public.room_availability(p_stay bigint, p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if p_from is null or p_to is null or p_to - p_from not between 1 and 400 then
    raise exception 'Choose 1 to 400 nights' using errcode = 'invalid_parameter_value';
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

-- ---------- Booking ----------

-- Now for up to a year. Keeps the cancellation rule of the day of booking.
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
    or p_check_out - p_check_in not between 1 and 365 then
    raise exception 'bad_dates';
  end if;

  -- The lock makes two people who book the same room type at once wait for each other.
  select r.*, a.id as stay_id, a.instant_booking, a.free_cancel_days, a.late_refund_percent into room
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
    contact_phone, guest_name, guest_note, free_cancel_days, late_refund_percent
  ) values (
    auth.uid(), room.stay_id, p_room, room.name, nights, p_check_in, p_check_out, p_guests, p_rooms, p_total, new_status,
    p_phone, btrim(p_name), nullif(btrim(p_note), ''), room.free_cancel_days, room.late_refund_percent
  );
  return new_status;
end;
$$;

-- A guest who calls or stands at the desk. An admin books for them, and the booking is confirmed.
create or replace function public.book_at_desk(
  p_room bigint, p_check_in date, p_check_out date, p_rooms integer, p_guests integer, p_name text, p_phone text, p_note text default null
) returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  room record;
  nights jsonb;
  night_sum integer;
  least_free integer;
  today date := (now() at time zone 'Asia/Dhaka')::date;
  new_id bigint;
begin
  if not private.is_admin() then raise exception 'Admins only' using errcode = 'insufficient_privilege'; end if;
  if p_check_in is null or p_check_out is null or p_check_in < today or p_check_in > today + 365 or p_check_out - p_check_in not between 1 and 365 then
    raise exception 'bad_dates';
  end if;
  select r.*, a.id as stay_id, a.free_cancel_days, a.late_refund_percent into room
  from public.stay_rooms r join public.accommodations a on a.id = r.accommodation_id where r.id = p_room for update of r;
  if not found then raise exception 'room_gone'; end if;
  if p_rooms is null or p_guests is null or p_rooms not between 1 and 20 or p_guests not between 1 and p_rooms * room.max_guests then raise exception 'too_many_guests'; end if;
  select jsonb_agg(jsonb_build_object('day', n.day, 'price', n.price)), sum(n.price), min(n.free) into nights, night_sum, least_free
    from private.room_nights(p_room, p_check_in, p_check_out) n;
  if least_free < p_rooms then raise exception 'room_full'; end if;
  insert into public.accommodation_bookings (
    user_id, accommodation_id, room_id, room_name, night_prices, check_in, check_out, guests, rooms, total_bdt, status,
    contact_phone, guest_name, guest_note, free_cancel_days, late_refund_percent, walk_in
  ) values (
    auth.uid(), room.stay_id, p_room, room.name, nights, p_check_in, p_check_out, p_guests, p_rooms, night_sum * p_rooms, 'confirmed',
    p_phone, btrim(p_name), nullif(btrim(p_note), ''), room.free_cancel_days, room.late_refund_percent, true
  ) returning id into new_id;
  return new_id;
end;
$$;

-- Other days, rooms or guests for a booking. Nights that were already booked keep their price.
-- The guest can do this before check-in. An admin can also change the last day of a guest who is staying.
create or replace function public.change_room(
  p_booking bigint, p_check_in date, p_check_out date, p_rooms integer, p_guests integer, p_total integer
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  b public.accommodation_bookings;
  room public.stay_rooms;
  nights jsonb;
  night_sum integer;
  least_free integer;
  today date := (now() at time zone 'Asia/Dhaka')::date;
  is_admin boolean := private.is_admin();
begin
  if not private.is_active() then raise exception 'Please log in first' using errcode = 'insufficient_privilege'; end if;
  select * into b from public.accommodation_bookings where id = p_booking and (user_id = auth.uid() or is_admin) for update;
  if b.id is null or b.room_id is null or b.status not in ('pending', 'confirmed') or b.checked_out_at is not null or b.no_show_at is not null
    or (not is_admin and (b.checked_in_at is not null or b.check_in < today)) then
    raise exception 'not_possible';
  end if;
  if exists (select 1 from public.booking_payments p where p.booking_id = b.id and (p.status = 'sent' or (p.part = 'rest' and p.status = 'received'))) then
    raise exception 'payment_open';
  end if;
  if p_check_in is null or p_check_out is null or p_check_out - p_check_in not between 1 and 365 or p_check_in > today + 365 or p_check_out < today
    or (b.checked_in_at is not null and p_check_in <> b.check_in) or (p_check_in <> b.check_in and p_check_in < today) then
    raise exception 'bad_dates';
  end if;
  select * into room from public.stay_rooms where id = b.room_id for update;
  if p_rooms is null or p_guests is null or p_rooms not between 1 and 20 or p_guests not between 1 and p_rooms * room.max_guests then raise exception 'too_many_guests'; end if;

  select jsonb_agg(jsonb_build_object('day', n.day, 'price', n.price) order by n.day), sum(n.price), min(n.free) into nights, night_sum, least_free
  from (
    select r.day, coalesce((select (old ->> 'price')::integer from jsonb_array_elements(b.night_prices) old where (old ->> 'day')::date = r.day), r.price) as price,
      -- The rooms this booking already has stay available to it, also when the hotel closed a day in the meantime.
      case when r.day < today then p_rooms when r.day >= b.check_in and r.day < b.check_out then greatest(r.free, b.rooms) else r.free end as free
    from private.room_nights_except(b.room_id, p_check_in, p_check_out, b.id) r
  ) n;
  if least_free < p_rooms then raise exception 'room_full'; end if;
  if night_sum * p_rooms is distinct from p_total then raise exception 'price_changed'; end if;
  if p_total < (select coalesce(sum(amount_bdt), 0) from public.booking_payments where booking_id = b.id and status = 'received') then
    raise exception 'already_paid_more';
  end if;
  update public.accommodation_bookings set check_in = p_check_in, check_out = p_check_out, rooms = p_rooms, guests = p_guests,
    night_prices = nights, total_bdt = p_total, changed_at = now() where id = b.id;
end;
$$;

-- ---------- Cancelling and refunds ----------

-- Returns false when it can no longer be cancelled. The refund follows the rule from the day of booking.
create or replace function public.cancel_room(p_booking bigint, p_reason text default null) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Dhaka')::date;
begin
  if not private.is_active() then raise exception 'Please log in first' using errcode = 'insufficient_privilege'; end if;
  update public.accommodation_bookings set status = 'cancelled', cancel_reason = nullif(btrim(p_reason), ''),
      refund_percent = case when free_cancel_days is null then null when today <= check_in - free_cancel_days then 100 else coalesce(late_refund_percent, 0) end
    where id = p_booking and user_id = auth.uid() and room_id is not null and status in ('pending', 'confirmed')
      and check_in >= today and checked_in_at is null and no_show_at is null;
  return found;
end;
$$;

create or replace function public.cancel_booking(kind text, booking_id bigint) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_active() then
    raise exception 'Please log in first' using errcode = 'insufficient_privilege';
  end if;
  if kind = 'stay' then
    if public.cancel_room(booking_id) then return true; end if;
    update public.accommodation_bookings set status = 'cancelled'
      where id = booking_id and user_id = auth.uid() and room_id is null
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

-- When the hotel declines, the guest gets everything back.
create or replace function private.keep_checked_in() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.status = old.status then return new; end if;
  if old.checked_in_at is not null then raise exception 'checked_in'; end if;
  if new.status = 'rejected' then new.refund_percent := 100; elsif new.status in ('pending', 'confirmed') then new.refund_percent := null; end if;
  return new;
end;
$$;

-- An admin records that the hotel gave money back. p_amount can be 0 when nothing is due.
create or replace function public.record_refund(p_booking bigint, p_amount integer, p_note text default null) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  received integer;
begin
  if not private.is_admin() then raise exception 'Admins only' using errcode = 'insufficient_privilege'; end if;
  select coalesce(sum(amount_bdt), 0) into received from public.booking_payments where booking_id = p_booking and status = 'received';
  if p_amount is null or p_amount not between 0 and received then raise exception 'bad_refund'; end if;
  update public.accommodation_bookings set refund_bdt = p_amount, refund_note = nullif(btrim(p_note), ''), refunded_at = now()
    where id = p_booking and refunded_at is null and (status in ('cancelled', 'rejected') or no_show_at is not null);
  if not found then raise exception 'not_possible'; end if;
end;
$$;

-- ---------- Payments and desk ----------

-- The second half is what remains of the price, with the extra charges.
create or replace function private.payable(b public.accommodation_bookings, p_part text) returns integer
language plpgsql stable security definer set search_path = ''
as $$
declare
  advance integer;
begin
  if b.id is null or b.room_id is null or b.status <> 'confirmed' or b.checked_out_at is not null or b.no_show_at is not null or p_part not in ('advance', 'rest') then
    raise exception 'not_payable';
  end if;
  if exists (select 1 from public.booking_payments p where p.booking_id = b.id and p.part = p_part and p.status <> 'refused') then
    raise exception 'already_paid';
  end if;
  if p_part = 'advance' then return private.payment_amount(b.total_bdt, 'advance'); end if;
  select p.amount_bdt into advance from public.booking_payments p where p.booking_id = b.id and p.part = 'advance' and p.status = 'received';
  if b.checked_in_at is null or advance is null then raise exception 'not_payable'; end if;
  return b.total_bdt - advance + (select coalesce(sum(e.amount_bdt), 0) from public.booking_extras e where e.booking_id = b.id);
end;
$$;

-- p_step: 'in', 'out', 'no_show', or 'undo' for a check-in or no-show by mistake.
create or replace function public.hotel_desk(p_booking bigint, p_step text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  b public.accommodation_bookings;
  today date := (now() at time zone 'Asia/Dhaka')::date;
begin
  if not private.is_admin() then raise exception 'Admins only' using errcode = 'insufficient_privilege'; end if;
  select * into b from public.accommodation_bookings where id = p_booking for update;
  if b.id is null or b.room_id is null or b.status <> 'confirmed' or b.checked_out_at is not null then raise exception 'not_possible'; end if;

  if p_step = 'in' and b.checked_in_at is null and b.no_show_at is null then
    if today < b.check_in or today >= b.check_out then raise exception 'wrong_day'; end if;
    if not exists (select 1 from public.booking_payments where booking_id = b.id and part = 'advance' and status = 'received') then raise exception 'advance_missing'; end if;
    update public.accommodation_bookings set checked_in_at = now() where id = b.id;
  elsif p_step = 'out' and b.checked_in_at is not null then
    if not exists (select 1 from public.booking_payments where booking_id = b.id and part = 'rest' and status = 'received') then raise exception 'rest_missing'; end if;
    update public.accommodation_bookings set checked_out_at = now() where id = b.id;
  elsif p_step = 'no_show' and b.checked_in_at is null and b.no_show_at is null then
    if today <= b.check_in then raise exception 'too_early'; end if;
    update public.accommodation_bookings set no_show_at = now(), refund_percent = case when free_cancel_days is null then null else 0 end where id = b.id;
  elsif p_step = 'undo' and b.no_show_at is not null and b.refunded_at is null then
    perform 1 from public.stay_rooms where id = b.room_id for update;
    if today < b.check_out and (select min(n.free) from private.room_nights(b.room_id, today, b.check_out) n) < b.rooms then raise exception 'room_full'; end if;
    update public.accommodation_bookings set no_show_at = null, refund_percent = null where id = b.id;
  elsif p_step = 'undo' and b.checked_in_at is not null then
    if exists (select 1 from public.booking_payments where booking_id = b.id and part = 'rest' and status <> 'refused') then raise exception 'not_possible'; end if;
    update public.accommodation_bookings set checked_in_at = null where id = b.id;
  else
    raise exception 'not_possible';
  end if;
end;
$$;

revoke execute on function public.book_at_desk(bigint, date, date, integer, integer, text, text, text), public.change_room(bigint, date, date, integer, integer, integer),
  public.cancel_room(bigint, text), public.record_refund(bigint, integer, text) from public, anon;
grant execute on function public.book_at_desk(bigint, date, date, integer, integer, text, text, text), public.change_room(bigint, date, date, integer, integer, integer),
  public.cancel_room(bigint, text), public.record_refund(bigint, integer, text) to authenticated;

commit;

-- Makes the changes available to the website immediately.
notify pgrst, 'reload schema';

select 'The hotel desk is ready' as result;
