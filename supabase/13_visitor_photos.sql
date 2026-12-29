-- Photos that users share of places they visited. An admin approves each one.
-- Run after 12_journey_details.sql. Safe to run more than once.

begin;

-- The files go into the story-images bucket, in a folder named after the user's id (see 05_stories.sql).
create table if not exists public.visitor_photos (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  author_name text not null,
  destination_id bigint not null references public.destinations (id) on delete cascade,
  attraction_id bigint references public.attractions (id) on delete set null,
  image_path text not null unique,
  caption text not null check (char_length(caption) between 1 and 200),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  check (split_part(image_path, '/', 1) = user_id::text)
);
create index if not exists visitor_photos_destination_idx on public.visitor_photos (destination_id, status);
create index if not exists visitor_photos_user_idx on public.visitor_photos (user_id);
create index if not exists visitor_photos_attraction_idx on public.visitor_photos (attraction_id);

-- Profiles are private, so the public name is stored with the photo.
create or replace function private.prepare_visitor_photo() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  select name into new.author_name from public.profiles where id = new.user_id;
  if new.attraction_id is not null and not exists (
    select 1 from public.attractions where id = new.attraction_id and destination_id = new.destination_id
  ) then
    raise exception 'This spot belongs to another place' using errcode = '23514';
  end if;
  -- One upload at a time per user, so the limit below cannot be passed by sending many at once.
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 13));
  if (select count(*) from public.visitor_photos
      where user_id = new.user_id and destination_id = new.destination_id) >= 10 then
    raise exception 'Photo limit reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create or replace trigger prepare_visitor_photo before insert on public.visitor_photos
  for each row execute function private.prepare_visitor_photo();

create or replace function private.rename_photo_author() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.visitor_photos set author_name = new.name where user_id = new.id;
  return null;
end;
$$;

create or replace trigger rename_photo_author after update of name on public.profiles
  for each row execute function private.rename_photo_author();

revoke all on public.visitor_photos from anon, authenticated;
grant select on public.visitor_photos to anon, authenticated;
grant insert (destination_id, attraction_id, image_path, caption), update (status), delete on public.visitor_photos to authenticated;

alter table public.visitor_photos enable row level security;
drop policy if exists "Read approved, own or as admin" on public.visitor_photos;
create policy "Read approved, own or as admin" on public.visitor_photos for select to anon, authenticated
  using (status = 'approved' or user_id = (select auth.uid()) or (select private.is_admin()));
drop policy if exists "Add own" on public.visitor_photos;
create policy "Add own" on public.visitor_photos for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_active()));
drop policy if exists "Admin moderate" on public.visitor_photos;
create policy "Admin moderate" on public.visitor_photos for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists "Delete own or as admin" on public.visitor_photos;
create policy "Delete own or as admin" on public.visitor_photos for delete to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

commit;

-- Makes the new table available to the website immediately.
notify pgrst, 'reload schema';

select 'Visitor photos are ready' as result;
