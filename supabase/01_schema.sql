-- Bangladesh Tourism Management System: tables and access rules.
-- Run once on a new Supabase project (SQL Editor), then run 02_seed.sql.

begin;

-- ---------- Types ----------

create type user_role as enum ('user', 'admin');
create type division as enum ('barishal', 'chattogram', 'dhaka', 'khulna', 'mymensingh', 'rajshahi', 'rangpur', 'sylhet');
create type budget_level as enum ('low', 'medium', 'high');
create type accommodation_type as enum ('hotel', 'resort', 'guest_house');
create type transport_mode as enum ('bus', 'train', 'launch', 'flight', 'car');
create type transport_status as enum ('on_time', 'delayed', 'cancelled');
create type booking_status as enum ('pending', 'confirmed', 'rejected', 'cancelled');
create type moderation_status as enum ('pending', 'approved', 'rejected');

-- ---------- Users ----------
-- Supabase Auth keeps emails and passwords in auth.users. This table adds our own fields.

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  role user_role not null default 'user',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- Destinations ----------

create table categories (
  id bigint generated always as identity primary key,
  name text not null unique,
  slug text not null unique
);

create table destinations (
  id bigint generated always as identity primary key,
  category_id bigint not null references categories (id),
  name text not null,
  slug text not null unique,
  division division not null,
  district text not null,
  summary text not null,
  description text not null,
  visiting_tips text,
  best_season text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  budget_level budget_level not null,
  -- Local spending per person per day, without accommodation or transport there.
  daily_cost_bdt integer not null check (daily_cost_bdt >= 0),
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);
create index on destinations (category_id);
create index on destinations (division);

-- Interests and activities; also the features used for recommendations.
create table tags (
  id bigint generated always as identity primary key,
  name text not null unique
);

create table destination_tags (
  destination_id bigint not null references destinations (id) on delete cascade,
  tag_id bigint not null references tags (id) on delete cascade,
  primary key (destination_id, tag_id)
);
create index on destination_tags (tag_id);

create table destination_images (
  id bigint generated always as identity primary key,
  destination_id bigint not null references destinations (id) on delete cascade,
  url text not null,
  alt_text text not null,
  credit text,
  is_cover boolean not null default false
);
create index on destination_images (destination_id);

create table attractions (
  id bigint generated always as identity primary key,
  destination_id bigint not null references destinations (id) on delete cascade,
  name text not null,
  description text,
  latitude double precision,
  longitude double precision,
  unique (destination_id, name)
);

-- ---------- Accommodation and transport ----------

create table accommodations (
  id bigint generated always as identity primary key,
  destination_id bigint not null references destinations (id),
  name text not null,
  type accommodation_type not null,
  address text,
  phone text,
  description text,
  price_per_night_bdt integer not null check (price_per_night_bdt >= 0),
  is_active boolean not null default true,
  unique (destination_id, name)
);

create table transport_options (
  id bigint generated always as identity primary key,
  destination_id bigint not null references destinations (id),
  mode transport_mode not null,
  operator text not null,
  origin text not null,
  departure_time time,
  duration_minutes integer check (duration_minutes > 0),
  fare_bdt integer not null check (fare_bdt >= 0),
  -- Updated by an admin, since no public live transport API is assumed.
  status transport_status not null default 'on_time',
  status_note text,
  status_updated_at timestamptz,
  is_active boolean not null default true,
  unique nulls not distinct (destination_id, mode, operator, origin, departure_time)
);

-- Bookings are requests that an admin confirms or rejects.
-- total_bdt is always calculated by the triggers below, never sent by the browser.
create table accommodation_bookings (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references profiles (id) on delete cascade,
  accommodation_id bigint not null references accommodations (id),
  check_in date not null,
  check_out date not null,
  guests integer not null check (guests between 1 and 50),
  rooms integer not null default 1 check (rooms between 1 and 20),
  total_bdt integer not null,
  status booking_status not null default 'pending',
  admin_note text,
  created_at timestamptz not null default now(),
  check (check_out > check_in and check_out - check_in <= 60)
);
create index on accommodation_bookings (user_id);
create index on accommodation_bookings (accommodation_id);

create table transport_bookings (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references profiles (id) on delete cascade,
  transport_option_id bigint not null references transport_options (id),
  travel_date date not null,
  seats integer not null check (seats between 1 and 50),
  total_bdt integer not null,
  status booking_status not null default 'pending',
  admin_note text,
  created_at timestamptz not null default now()
);
create index on transport_bookings (user_id);
create index on transport_bookings (transport_option_id);

-- ---------- Trip planning ----------

create table itineraries (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  start_date date,
  days integer not null check (days between 1 and 60),
  travelers integer not null default 1 check (travelers between 1 and 50),
  transport_mode transport_mode,
  accommodation_type accommodation_type,
  estimated_budget_bdt integer check (estimated_budget_bdt >= 0),
  created_at timestamptz not null default now()
);
create index on itineraries (user_id);

create table itinerary_items (
  id bigint generated always as identity primary key,
  itinerary_id bigint not null references itineraries (id) on delete cascade,
  destination_id bigint not null references destinations (id),
  day_number integer not null check (day_number >= 1),
  position integer not null check (position >= 1),
  note text check (char_length(note) <= 500)
);
create index on itinerary_items (itinerary_id, day_number, position);
create index on itinerary_items (destination_id);

-- ---------- User activity ----------

create table favorites (
  user_id uuid not null default auth.uid() references profiles (id) on delete cascade,
  destination_id bigint not null references destinations (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, destination_id)
);
create index on favorites (destination_id);

create table reviews (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references profiles (id) on delete cascade,
  destination_id bigint not null references destinations (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text check (char_length(comment) <= 2000),
  status moderation_status not null default 'pending',
  created_at timestamptz not null default now(),
  unique (user_id, destination_id)
);
create index on reviews (destination_id, status);

create table posts (
  id bigint generated always as identity primary key,
  author_id uuid not null default auth.uid() references profiles (id) on delete cascade,
  destination_id bigint references destinations (id) on delete set null,
  title text not null check (char_length(title) between 1 and 160),
  body text not null check (char_length(body) between 1 and 20000),
  image_url text,
  status moderation_status not null default 'pending',
  created_at timestamptz not null default now()
);
create index on posts (author_id);
create index on posts (destination_id);

create table travel_tips (
  id bigint generated always as identity primary key,
  title text not null unique,
  body text not null
);

create table emergency_contacts (
  id bigint generated always as identity primary key,
  name text not null unique,
  phone text not null,
  note text
);

-- ---------- Helper functions ----------
-- Kept in a schema that the Supabase API does not expose.

create schema private;
grant usage on schema private to anon, authenticated;

create function private.is_active() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and is_active);
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and is_active and role = 'admin'
  );
$$;

-- Creates the profile when someone registers. The role is never read from user input.
create function private.create_profile() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'name'), 100), ''), 'Traveller')
  );
  return new;
end;
$$;

create trigger create_profile after insert on auth.users
  for each row execute function private.create_profile();

create function private.price_accommodation_booking() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.check_in < current_date then
    raise exception 'Check-in cannot be in the past' using errcode = 'check_violation';
  end if;
  select price_per_night_bdt * new.rooms * (new.check_out - new.check_in)
    into new.total_bdt
    from public.accommodations where id = new.accommodation_id and is_active;
  if new.total_bdt is null then
    raise exception 'This accommodation is not available' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger price_booking before insert on accommodation_bookings
  for each row execute function private.price_accommodation_booking();

create function private.price_transport_booking() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.travel_date < current_date then
    raise exception 'Travel date cannot be in the past' using errcode = 'check_violation';
  end if;
  select fare_bdt * new.seats into new.total_bdt
    from public.transport_options
    where id = new.transport_option_id and is_active and status <> 'cancelled';
  if new.total_bdt is null then
    raise exception 'This transport option is not available' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger price_booking before insert on transport_bookings
  for each row execute function private.price_transport_booking();

-- ---------- Permissions ----------
-- Grants decide which columns can be touched; the policies further down decide which rows.

revoke all on all tables in schema public from anon, authenticated;

grant select on
  categories, destinations, tags, destination_tags, destination_images, attractions,
  accommodations, transport_options, reviews, posts, travel_tips, emergency_contacts
to anon, authenticated;

grant insert, update, delete on
  categories, destinations, tags, destination_tags, destination_images, attractions,
  accommodations, transport_options, travel_tips, emergency_contacts
to authenticated;

-- Role and is_active are left out, so nobody can promote themselves.
grant select on profiles to authenticated;
grant update (name) on profiles to authenticated;

grant select, insert, delete on favorites to authenticated;
grant select, insert, update, delete on itineraries, itinerary_items to authenticated;

grant select, delete on reviews, posts to authenticated;
grant insert (destination_id, rating, comment) on reviews to authenticated;
grant insert (destination_id, title, body, image_url) on posts to authenticated;
grant update (status) on reviews, posts to authenticated;

grant select on accommodation_bookings, transport_bookings to authenticated;
grant insert (accommodation_id, check_in, check_out, guests, rooms) on accommodation_bookings to authenticated;
grant insert (transport_option_id, travel_date, seats) on transport_bookings to authenticated;
grant update (status, admin_note) on accommodation_bookings, transport_bookings to authenticated;

-- ---------- Row level security ----------

alter table profiles enable row level security;
create policy "Read own profile" on profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
create policy "Rename own profile" on profiles for update to authenticated
  using (id = (select auth.uid()) and (select private.is_active()))
  with check (id = (select auth.uid()));

-- Public content: everyone reads, admins write.
alter table destinations enable row level security;
create policy "Read published" on destinations for select to anon, authenticated
  using (is_published or (select private.is_admin()));

do $$
declare
  t text;
begin
  foreach t in array array['categories', 'tags', 'travel_tips', 'emergency_contacts'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "Read" on %I for select to anon, authenticated using (true)', t);
  end loop;

  -- Visible only when the parent destination is.
  foreach t in array array['destination_tags', 'destination_images', 'attractions', 'accommodations', 'transport_options'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "Read with destination" on %I for select to anon, authenticated
      using (exists (select 1 from destinations d where d.id = destination_id))', t);
  end loop;

  foreach t in array array['categories', 'destinations', 'tags', 'destination_tags', 'destination_images', 'attractions',
                           'accommodations', 'transport_options', 'travel_tips', 'emergency_contacts'] loop
    execute format('create policy "Admin insert" on %I for insert to authenticated with check ((select private.is_admin()))', t);
    execute format('create policy "Admin update" on %I for update to authenticated
      using ((select private.is_admin())) with check ((select private.is_admin()))', t);
    execute format('create policy "Admin delete" on %I for delete to authenticated using ((select private.is_admin()))', t);
  end loop;

  -- Booking requests: made and read by the user, decided by an admin.
  foreach t in array array['accommodation_bookings', 'transport_bookings'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "Read own" on %I for select to authenticated
      using (user_id = (select auth.uid()) or (select private.is_admin()))', t);
    execute format('create policy "Request own" on %I for insert to authenticated
      with check (user_id = (select auth.uid()) and (select private.is_active()))', t);
    execute format('create policy "Admin decide" on %I for update to authenticated
      using ((select private.is_admin())) with check ((select private.is_admin()))', t);
  end loop;
end;
$$;

-- Private to each user.
alter table favorites enable row level security;
create policy "Own favorites" on favorites for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (select private.is_active()));

alter table itineraries enable row level security;
create policy "Own itineraries" on itineraries for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (select private.is_active()));

alter table itinerary_items enable row level security;
create policy "Items of own itineraries" on itinerary_items for all to authenticated
  using (exists (select 1 from itineraries i where i.id = itinerary_id and i.user_id = (select auth.uid())))
  with check (
    (select private.is_active())
    and exists (select 1 from itineraries i where i.id = itinerary_id and i.user_id = (select auth.uid()))
  );

-- Moderated content: public once approved.
alter table reviews enable row level security;
create policy "Read approved, own or as admin" on reviews for select to anon, authenticated
  using (status = 'approved' or user_id = (select auth.uid()) or (select private.is_admin()));
create policy "Write own" on reviews for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_active()));
create policy "Admin moderate" on reviews for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Delete own or as admin" on reviews for delete to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

alter table posts enable row level security;
create policy "Read approved, own or as admin" on posts for select to anon, authenticated
  using (status = 'approved' or author_id = (select auth.uid()) or (select private.is_admin()));
create policy "Write own" on posts for insert to authenticated
  with check (author_id = (select auth.uid()) and (select private.is_active()));
create policy "Admin moderate" on posts for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Delete own or as admin" on posts for delete to authenticated
  using (author_id = (select auth.uid()) or (select private.is_admin()));

commit;
