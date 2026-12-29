-- Review author names, average ratings and favorite counts.
-- Run after 01_schema.sql and 02_seed.sql. Safe to run again.

begin;

-- Profiles are private, so the public author name is stored with the review.
alter table public.reviews add column if not exists author_name text;

-- Totals shown to everyone. Kept up to date by the triggers below.
alter table public.destinations
  add column if not exists favorite_count integer not null default 0,
  add column if not exists review_count integer not null default 0,
  add column if not exists rating_average numeric(3, 2);

create or replace function private.set_review_author() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  select name into new.author_name from public.profiles where id = new.user_id;
  return new;
end;
$$;

create or replace trigger set_review_author before insert on public.reviews
  for each row execute function private.set_review_author();

create or replace function private.rename_review_author() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.reviews set author_name = new.name where user_id = new.id;
  return null;
end;
$$;

create or replace trigger rename_review_author after update of name on public.profiles
  for each row execute function private.rename_review_author();

-- Only approved reviews count towards the rating.
create or replace function private.update_rating() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  place_id bigint := coalesce(new.destination_id, old.destination_id);
begin
  update public.destinations set
    review_count = (select count(*) from public.reviews where destination_id = place_id and status = 'approved'),
    rating_average = (select avg(rating) from public.reviews where destination_id = place_id and status = 'approved')
  where id = place_id;
  return null;
end;
$$;

create or replace trigger update_rating after insert or update of status, rating or delete on public.reviews
  for each row execute function private.update_rating();

create or replace function private.update_favorite_count() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.destinations set favorite_count = favorite_count + 1 where id = new.destination_id;
  else
    update public.destinations set favorite_count = favorite_count - 1 where id = old.destination_id;
  end if;
  return null;
end;
$$;

create or replace trigger update_favorite_count after insert or delete on public.favorites
  for each row execute function private.update_favorite_count();

-- Bring existing rows up to date.
update public.reviews r set author_name = p.name from public.profiles p where p.id = r.user_id;
alter table public.reviews alter column author_name set not null;
update public.destinations d set
  favorite_count = (select count(*) from public.favorites f where f.destination_id = d.id),
  review_count = (select count(*) from public.reviews r where r.destination_id = d.id and r.status = 'approved'),
  rating_average = (select avg(rating) from public.reviews r where r.destination_id = d.id and r.status = 'approved');

commit;

select 'Reviews and favorites are ready' as result;
