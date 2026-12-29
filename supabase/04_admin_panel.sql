-- Photo storage, user management and safer deleting for the admin panel.
-- Run after 03_reviews_favorites.sql. Safe to run again.

begin;

-- ---------- Photos ----------
-- Anyone can view photos. Only admins can upload or delete them.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('destination-images', 'destination-images', true, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admin read destination images" on storage.objects;
create policy "Admin read destination images" on storage.objects for select to authenticated
  using (bucket_id = 'destination-images' and (select private.is_admin()));
drop policy if exists "Admin upload destination images" on storage.objects;
create policy "Admin upload destination images" on storage.objects for insert to authenticated
  with check (bucket_id = 'destination-images' and (select private.is_admin()));
drop policy if exists "Admin delete destination images" on storage.objects;
create policy "Admin delete destination images" on storage.objects for delete to authenticated
  using (bucket_id = 'destination-images' and (select private.is_admin()));

-- ---------- Deleting destinations ----------
-- Hotels and transport go with their destination. Anything already booked or in a
-- trip plan still blocks deleting, so no user loses data.

alter table public.accommodations
  drop constraint if exists accommodations_destination_id_fkey,
  add constraint accommodations_destination_id_fkey
    foreign key (destination_id) references public.destinations (id) on delete cascade;
alter table public.transport_options
  drop constraint if exists transport_options_destination_id_fkey,
  add constraint transport_options_destination_id_fkey
    foreign key (destination_id) references public.destinations (id) on delete cascade;

-- ---------- Users ----------
-- Both functions check that the caller is an admin.

create or replace function public.admin_list_users()
returns table (id uuid, name text, email text, role public.user_role, is_active boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Admins only' using errcode = 'insufficient_privilege';
  end if;
  return query
    select p.id, p.name, u.email::text, p.role, p.is_active, p.created_at
    from public.profiles p join auth.users u on u.id = p.id
    order by p.created_at desc;
end;
$$;

create or replace function public.admin_update_user(user_id uuid, new_role public.user_role, new_is_active boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Admins only' using errcode = 'insufficient_privilege';
  end if;
  -- Prevents an admin from locking themselves out.
  if user_id = auth.uid() then
    raise exception 'You cannot change your own access' using errcode = 'check_violation';
  end if;
  update public.profiles p set role = new_role, is_active = new_is_active where p.id = user_id;
end;
$$;

revoke execute on function public.admin_list_users(), public.admin_update_user(uuid, public.user_role, boolean) from public, anon;
grant execute on function public.admin_list_users(), public.admin_update_user(uuid, public.user_role, boolean) to authenticated;

commit;

select 'The admin panel is ready' as result;
