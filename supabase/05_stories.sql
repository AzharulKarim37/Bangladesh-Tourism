-- Travel stories written by users, with an optional photo.
-- Run after 04_admin_panel.sql. Safe to run again.

begin;

-- Stories store the place of their photo in our own storage, never an outside address.
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'posts' and column_name = 'image_url') then
    alter table public.posts rename column image_url to image_path;
  end if;
end;
$$;

alter table public.posts
  add column if not exists image_alt text,
  add column if not exists author_name text;

alter table public.posts drop constraint if exists posts_image_check;
alter table public.posts add constraint posts_image_check check (
  image_path is null
  or (split_part(image_path, '/', 1) = author_id::text and image_alt is not null and char_length(image_alt) between 1 and 200)
);

grant insert (image_path, image_alt) on public.posts to authenticated;

-- Profiles are private, so the public author name is stored with the story.
create or replace function private.set_post_author() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  select name into new.author_name from public.profiles where id = new.author_id;
  return new;
end;
$$;

create or replace trigger set_post_author before insert on public.posts
  for each row execute function private.set_post_author();

create or replace function private.rename_post_author() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.posts set author_name = new.name where author_id = new.id;
  return null;
end;
$$;

create or replace trigger rename_post_author after update of name on public.profiles
  for each row execute function private.rename_post_author();

update public.posts s set author_name = p.name from public.profiles p where p.id = s.author_id;
alter table public.posts alter column author_name set not null;

-- ---------- Photos ----------
-- Users upload into a folder named after their own id. Admins can delete any photo.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('story-images', 'story-images', true, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Read own story images or as admin" on storage.objects;
create policy "Read own story images or as admin" on storage.objects for select to authenticated
  using (bucket_id = 'story-images'
    and (split_part(name, '/', 1) = (select auth.uid())::text or (select private.is_admin())));
drop policy if exists "Upload own story images" on storage.objects;
create policy "Upload own story images" on storage.objects for insert to authenticated
  with check (bucket_id = 'story-images'
    and split_part(name, '/', 1) = (select auth.uid())::text and (select private.is_active()));
drop policy if exists "Delete own story images or as admin" on storage.objects;
create policy "Delete own story images or as admin" on storage.objects for delete to authenticated
  using (bucket_id = 'story-images'
    and (split_part(name, '/', 1) = (select auth.uid())::text or (select private.is_admin())));

commit;

select 'Stories are ready' as result;
