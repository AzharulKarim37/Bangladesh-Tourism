-- Hotel payments in two halves, check-in and check-out, and kinds of rooms for the search.
-- Run after 26_partner_hotels.sql. Safe to run more than once. Hotels, rooms and bookings are kept.

begin;

-- ---------- Kinds of rooms ----------

alter table public.stay_rooms add column if not exists kind text
  check (kind in ('single', 'double', 'twin', 'triple', 'family', 'deluxe', 'suite', 'dormitory'));
alter table public.stay_rooms add column if not exists has_ac boolean; -- null: not known

update public.stay_rooms set kind = case
    when name ~* 'delux' then 'deluxe' when name ~* 'suite' then 'suite' when name ~* 'family' then 'family' when name ~* 'twin' then 'twin'
    when name ~* 'triple' then 'triple' when name ~* 'double' then 'double' when name ~* 'single' then 'single' when name ~* 'dorm' then 'dormitory' end
  where kind is null;

-- ---------- Where guests send their payment ----------

create table if not exists public.stay_accounts (
  id bigint generated always as identity primary key,
  accommodation_id bigint not null references public.accommodations (id) on delete cascade,
  method text not null check (method in ('bkash', 'nagad', 'rocket', 'bank')),
  account text not null check (char_length(btrim(account)) between 5 and 200),
  holder text check (char_length(holder) <= 120),
  unique (accommodation_id, method)
);

-- ---------- Check-in, check-out and payments ----------

alter table public.accommodation_bookings add column if not exists checked_in_at timestamptz;
alter table public.accommodation_bookings add column if not exists checked_out_at timestamptz;

create table if not exists public.booking_payments (
  id bigint generated always as identity primary key,
  booking_id bigint not null references public.accommodation_bookings (id) on delete cascade,
  part text not null check (part in ('advance', 'rest')), -- half before the stay, and the rest at check-out
  method text not null check (method in ('bkash', 'nagad', 'rocket', 'bank', 'cash')),
  amount_bdt integer not null check (amount_bdt >= 0),
  reference text check (char_length(reference) <= 40), -- the transaction ID
  status text not null default 'sent' check (status in ('sent', 'received', 'refused')),
  created_at timestamptz not null default now()
);
create unique index if not exists booking_payments_once on public.booking_payments (booking_id, part) where status <> 'refused';
-- One transaction cannot pay for two bookings.
create unique index if not exists booking_payments_reference on public.booking_payments (method, upper(reference)) where status <> 'refused' and reference is not null;

revoke all on public.stay_accounts, public.booking_payments from anon, authenticated;
grant select, insert, update, delete on public.stay_accounts to authenticated;
grant select on public.booking_payments to authenticated;
alter table public.stay_accounts enable row level security;
alter table public.booking_payments enable row level security;

drop policy if exists "Admin all" on public.stay_accounts;
create policy "Admin all" on public.stay_accounts for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists "Read with hotel" on public.stay_accounts;
create policy "Read with hotel" on public.stay_accounts for select to authenticated
  using (exists (select 1 from public.accommodations a where a.id = accommodation_id));
-- Follows the booking: its owner and admins.
drop policy if exists "Read with booking" on public.booking_payments;
create policy "Read with booking" on public.booking_payments for select to authenticated
  using (exists (select 1 from public.accommodation_bookings b where b.id = booking_id));

-- The advance is half, rounded up to a whole taka.
create or replace function private.payment_amount(p_total integer, p_part text) returns integer
language sql immutable set search_path = ''
as $$ select case when p_part = 'advance' then (p_total + 1) / 2 else p_total / 2 end; $$;

-- Raises an error unless this half can be paid now. Returns the amount.
create or replace function private.payable(b public.accommodation_bookings, p_part text) returns integer
language plpgsql stable security definer set search_path = ''
as $$
begin
  if b.id is null or b.room_id is null or b.status <> 'confirmed' or b.checked_out_at is not null or p_part not in ('advance', 'rest') then
    raise exception 'not_payable';
  end if;
  if exists (select 1 from public.booking_payments p where p.booking_id = b.id and p.part = p_part and p.status <> 'refused') then
    raise exception 'already_paid';
  end if;
  if p_part = 'rest' and (b.checked_in_at is null or not exists (
    select 1 from public.booking_payments p where p.booking_id = b.id and p.part = 'advance' and p.status = 'received')) then
    raise exception 'not_payable';
  end if;
  return private.payment_amount(b.total_bdt, p_part);
end;
$$;

-- A guest says that they sent the money. An admin checks it.
create or replace function public.pay_booking(p_booking bigint, p_part text, p_method text, p_reference text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  b public.accommodation_bookings;
begin
  if not private.is_active() then raise exception 'Please log in first' using errcode = 'insufficient_privilege'; end if;
  select * into b from public.accommodation_bookings where id = p_booking and user_id = auth.uid() for update;
  if p_reference is null or p_reference !~ '^[A-Za-z0-9-]{6,40}$' then raise exception 'bad_reference'; end if;
  if not exists (select 1 from public.stay_accounts a where a.accommodation_id = b.accommodation_id and a.method = p_method) then
    raise exception 'no_method';
  end if;
  insert into public.booking_payments (booking_id, part, method, amount_bdt, reference)
    values (p_booking, p_part, p_method, private.payable(b, p_part), upper(p_reference));
end;
$$;

-- An admin records money that the hotel already has, for example cash.
create or replace function public.record_payment(p_booking bigint, p_part text, p_method text, p_reference text default null) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  b public.accommodation_bookings;
begin
  if not private.is_admin() then raise exception 'Admins only' using errcode = 'insufficient_privilege'; end if;
  select * into b from public.accommodation_bookings where id = p_booking for update;
  insert into public.booking_payments (booking_id, part, method, amount_bdt, reference, status)
    values (p_booking, p_part, p_method, private.payable(b, p_part), nullif(upper(btrim(p_reference)), ''), 'received');
end;
$$;

-- Returns false when the payment was already checked.
create or replace function public.check_payment(p_payment bigint, p_received boolean) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'Admins only' using errcode = 'insufficient_privilege'; end if;
  update public.booking_payments set status = case when p_received then 'received' else 'refused' end where id = p_payment and status = 'sent';
  return found;
end;
$$;

-- p_step: 'in', 'out', or 'undo' for a check-in by mistake.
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

  if p_step = 'in' and b.checked_in_at is null then
    if today < b.check_in or today >= b.check_out then raise exception 'wrong_day'; end if;
    if not exists (select 1 from public.booking_payments where booking_id = b.id and part = 'advance' and status = 'received') then raise exception 'advance_missing'; end if;
    update public.accommodation_bookings set checked_in_at = now() where id = b.id;
  elsif p_step = 'out' and b.checked_in_at is not null then
    if not exists (select 1 from public.booking_payments where booking_id = b.id and part = 'rest' and status = 'received') then raise exception 'rest_missing'; end if;
    update public.accommodation_bookings set checked_out_at = now() where id = b.id;
  elsif p_step = 'undo' and b.checked_in_at is not null then
    if exists (select 1 from public.booking_payments where booking_id = b.id and part = 'rest' and status <> 'refused') then raise exception 'not_possible'; end if;
    update public.accommodation_bookings set checked_in_at = null where id = b.id;
  else
    raise exception 'not_possible';
  end if;
end;
$$;

revoke execute on function private.payment_amount(integer, text), private.payable(public.accommodation_bookings, text) from public, anon, authenticated;
revoke execute on function public.pay_booking(bigint, text, text, text), public.record_payment(bigint, text, text, text),
  public.check_payment(bigint, boolean), public.hotel_desk(bigint, text) from public, anon;
grant execute on function public.pay_booking(bigint, text, text, text), public.record_payment(bigint, text, text, text),
  public.check_payment(bigint, boolean), public.hotel_desk(bigint, text) to authenticated;

-- A guest who has checked in cannot be cancelled or declined any more.
create or replace function private.keep_checked_in() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if old.checked_in_at is not null and new.status <> old.status then raise exception 'checked_in'; end if;
  return new;
end;
$$;
drop trigger if exists keep_checked_in on public.accommodation_bookings;
create trigger keep_checked_in before update of status on public.accommodation_bookings
  for each row execute function private.keep_checked_in();

-- As before, but guests who leave early give the remaining nights back.
create or replace function private.room_nights(p_room bigint, p_from date, p_to date)
returns table (day date, price integer, free integer)
language sql stable security definer set search_path = ''
as $$
  select n.day,
    coalesce(o.price_bdt, case when extract(dow from n.day) in (4, 5) then r.weekend_price_bdt end, r.price_bdt),
    greatest(0, least(coalesce(o.open_rooms, r.total_rooms), r.total_rooms) - coalesce((
      select sum(b.rooms) from public.accommodation_bookings b
      where b.room_id = r.id and b.status in ('pending', 'confirmed') and b.check_in <= n.day and b.check_out > n.day
        and (b.checked_out_at is null or (b.checked_out_at at time zone 'Asia/Dhaka')::date > n.day)
    ), 0))::integer
  from public.stay_rooms r
  cross join (select p_from + g as day from generate_series(0, p_to - p_from - 1) g) n
  left join public.stay_room_days o on o.room_id = r.id and o.day = n.day
  where r.id = p_room
  order by n.day;
$$;
revoke execute on function private.room_nights(bigint, date, date) from public, anon, authenticated;

commit;

-- Makes the changes available to the website immediately.
notify pgrst, 'reload schema';

select 'Hotel payments and check-in are ready' as result;
