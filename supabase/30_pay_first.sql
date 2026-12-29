-- Pay first: a room is held for 30 minutes, and it is only booked when the hotel has received the first half.
-- Run after 29_room_numbers.sql. Safe to run more than once. Hotels, rooms, bookings and payments are kept.

begin;

-- Until when an unpaid booking keeps its room. Null: not limited, because a payment was sent or received.
alter table public.accommodation_bookings add column if not exists hold_until timestamptz;

create or replace function private.lapsed(p_status public.booking_status, p_hold timestamptz) returns boolean
language sql stable set search_path = ''
as $$ select p_status = 'pending' and p_hold is not null and p_hold < now(); $$;

-- The ways to pay of a hotel, without the account numbers, so that visitors see them before they log in.
alter table public.accommodations add column if not exists pay_methods text[] not null default '{}';
create or replace function private.list_pay_methods() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.accommodations a set pay_methods = coalesce((select array_agg(s.method order by s.method) from public.stay_accounts s where s.accommodation_id = a.id), '{}')
    where a.id in (coalesce(new.accommodation_id, old.accommodation_id), coalesce(old.accommodation_id, new.accommodation_id));
  return null;
end;
$$;
drop trigger if exists list_pay_methods on public.stay_accounts;
create trigger list_pay_methods after insert or update or delete on public.stay_accounts for each row execute function private.list_pay_methods();
update public.accommodations a set pay_methods = coalesce((select array_agg(s.method order by s.method) from public.stay_accounts s where s.accommodation_id = a.id), '{}')
  where a.is_partner;

-- ---------- No booking without the first half ----------

create or replace function private.pay_first() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.room_id is null then return new; end if;
  if tg_op = 'INSERT' then
    if not new.walk_in then
      new.status := 'pending';
      new.hold_until := now() + interval '30 minutes';
    end if;
  elsif new.status = 'confirmed' and old.status <> 'confirmed' then
    if not new.walk_in and (new.refunded_at is not null or not exists (
      select 1 from public.booking_payments where booking_id = new.id and part = 'advance' and status = 'received')) then
      raise exception 'advance_missing';
    end if;
    new.hold_until := null;
  end if;
  return new;
end;
$$;
drop trigger if exists pay_first on public.accommodation_bookings;
create trigger pay_first before insert or update of status on public.accommodation_bookings for each row execute function private.pay_first();

-- The payment decides about the booking: sent keeps the room, received books it, and not found gives 12 hours to try again.
create or replace function private.payment_books() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.part <> 'advance' then return null; end if;
  if new.status = 'received' then
    update public.accommodation_bookings set status = 'confirmed' where id = new.booking_id and status = 'pending';
  else
    update public.accommodation_bookings set hold_until = case when new.status = 'refused' then now() + interval '12 hours' end
      where id = new.booking_id and status = 'pending';
  end if;
  return null;
end;
$$;
drop trigger if exists payment_books on public.booking_payments;
create trigger payment_books after insert or update of status on public.booking_payments for each row execute function private.payment_books();

-- ---------- Free rooms, without holds that are over ----------

create or replace function private.room_nights_except(p_room bigint, p_from date, p_to date, p_except bigint)
returns table (day date, price integer, free integer)
language sql stable security definer set search_path = ''
as $$
  select n.day,
    coalesce(o.price_bdt, case when extract(dow from n.day) in (4, 5) then r.weekend_price_bdt end, r.price_bdt),
    greatest(0, least(coalesce(o.open_rooms, r.total_rooms), r.total_rooms) - coalesce((
      select sum(b.rooms) from public.accommodation_bookings b
      where b.room_id = r.id and b.id is distinct from p_except and b.status in ('pending', 'confirmed') and b.no_show_at is null and not private.lapsed(b.status, b.hold_until)
        and b.check_in <= n.day and b.check_out > n.day
        and (b.checked_out_at is null or (b.checked_out_at at time zone 'Asia/Dhaka')::date > n.day)
    ), 0))::integer
  from public.stay_rooms r
  cross join (select p_from + g as day from generate_series(0, p_to - p_from - 1) g) n
  left join public.stay_room_days o on o.room_id = r.id and o.day = n.day
  where r.id = p_room
  order by n.day;
$$;

create or replace function private.numbers_taken(p_room bigint, p_from date, p_to date, p_except bigint)
returns table (number text, first_night date, leaves date)
language sql stable security definer set search_path = ''
as $$
  select n.number, b.check_in, b.leaves
  from (
    select id, room_numbers, check_in, least(check_out, coalesce((checked_out_at at time zone 'Asia/Dhaka')::date, check_out)) as leaves
    from public.accommodation_bookings
    where room_id = p_room and status in ('pending', 'confirmed') and no_show_at is null and room_numbers is not null and not private.lapsed(status, hold_until)
  ) b
  cross join lateral unnest(private.numbers_of(b.room_numbers)) n (number)
  where b.id is distinct from p_except and b.check_in < p_to and b.leaves > p_from and b.leaves > b.check_in;
$$;
revoke execute on function private.lapsed(public.booking_status, timestamptz), private.room_nights_except(bigint, date, date, bigint),
  private.numbers_taken(bigint, date, date, bigint) from public, anon, authenticated;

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
  if not exists (select 1 from public.stay_accounts where accommodation_id = room.stay_id) then raise exception 'no_accounts'; end if;
  if (select count(*) from public.accommodation_bookings where user_id = auth.uid() and status = 'pending' and not private.lapsed(status, hold_until)) >= 5 then
    raise exception 'too_many_requests';
  end if;

  select jsonb_agg(jsonb_build_object('day', n.day, 'price', n.price)), sum(n.price), min(n.free)
    into nights, night_sum, least_free
    from private.room_nights(p_room, p_check_in, p_check_out) n;
  if least_free < p_rooms then raise exception 'room_full'; end if;
  if night_sum * p_rooms is distinct from p_total then raise exception 'price_changed'; end if;

  new_status := 'pending'; -- booked when the first half is received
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

-- ---------- Payments ----------

-- Now also for a booking that is only held. Who pays too late still gets the room when nobody else took it.
create or replace function private.payable(b public.accommodation_bookings, p_part text) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  advance integer;
begin
  if b.id is null or b.room_id is null or b.checked_out_at is not null or b.no_show_at is not null or p_part not in ('advance', 'rest')
    or not (b.status = 'confirmed' or (b.status = 'pending' and p_part = 'advance' and b.check_in >= (now() at time zone 'Asia/Dhaka')::date)) then
    raise exception 'not_payable';
  end if;
  if exists (select 1 from public.booking_payments p where p.booking_id = b.id and p.part = p_part and p.status <> 'refused') then
    raise exception 'already_paid';
  end if;
  if private.lapsed(b.status, b.hold_until) then
    perform 1 from public.stay_rooms where id = b.room_id for update;
    if (select min(n.free) from private.room_nights_except(b.room_id, b.check_in, b.check_out, b.id) n) < b.rooms
      or exists (select 1 from private.numbers_taken(b.room_id, b.check_in, b.check_out, b.id) t where t.number = any (private.numbers_of(b.room_numbers))) then
      raise exception 'hold_over';
    end if;
  end if;
  if p_part = 'advance' then return private.payment_amount(b.total_bdt, 'advance'); end if;
  select p.amount_bdt into advance from public.booking_payments p where p.booking_id = b.id and p.part = 'advance' and p.status = 'received';
  if b.checked_in_at is null or advance is null then raise exception 'not_payable'; end if;
  return b.total_bdt - advance + (select coalesce(sum(e.amount_bdt), 0) from public.booking_extras e where e.booking_id = b.id);
end;
$$;
revoke execute on function private.payable(public.accommodation_bookings, text) from public, anon, authenticated;

-- At the desk, the first half is paid while booking. p_numbers can be empty.
create or replace function public.desk_booking(
  p_room bigint, p_check_in date, p_check_out date, p_rooms integer, p_guests integer, p_name text, p_phone text, p_note text,
  p_numbers text, p_method text, p_reference text
) returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  new_id bigint;
begin
  if cardinality(private.numbers_of(p_numbers)) > 0 then
    new_id := public.book_at_desk_numbers(p_room, p_check_in, p_check_out, p_rooms, p_guests, p_name, p_phone, p_note, p_numbers);
  else
    new_id := public.book_at_desk(p_room, p_check_in, p_check_out, p_rooms, p_guests, p_name, p_phone, p_note);
  end if;
  perform public.record_payment(new_id, 'advance', p_method, p_reference);
  return new_id;
end;
$$;
revoke execute on function public.desk_booking(bigint, date, date, integer, integer, text, text, text, text, text, text) from public, anon;
grant execute on function public.desk_booking(bigint, date, date, integer, integer, text, text, text, text, text, text) to authenticated;
-- These book without a payment, so only desk_booking() uses them now.
revoke execute on function public.book_at_desk(bigint, date, date, integer, integer, text, text, text),
  public.book_at_desk_numbers(bigint, date, date, integer, integer, text, text, text, text) from public, anon, authenticated;

-- Requests from before this change get 24 hours to pay.
update public.accommodation_bookings b set hold_until = now() + interval '24 hours'
  where b.status = 'pending' and b.room_id is not null and b.hold_until is null
    and not exists (select 1 from public.booking_payments p where p.booking_id = b.id and p.status <> 'refused');

commit;

-- Makes the changes available to the website immediately.
notify pgrst, 'reload schema';

select 'Rooms are booked after payment. Hotels without a payment account: ' || count(*) as result
from public.accommodations where is_partner and pay_methods = '{}';
