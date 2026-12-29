-- The districts each user has visited, for the My map page.
-- Run after 09_trains.sql. Safe to run more than once.

begin;

create table if not exists public.visited_districts (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  district text not null check (district in (
    'bagerhat', 'bandarban', 'barguna', 'barishal', 'bhola', 'bogura', 'brahmanbaria', 'chandpur',
    'chapainawabganj', 'chattogram', 'chuadanga', 'coxsbazar', 'cumilla', 'dhaka', 'dinajpur', 'faridpur',
    'feni', 'gaibandha', 'gazipur', 'gopalganj', 'habiganj', 'jamalpur', 'jashore', 'jhalokati',
    'jhenaidah', 'joypurhat', 'khagrachhari', 'khulna', 'kishoreganj', 'kurigram', 'kushtia', 'lakshmipur',
    'lalmonirhat', 'madaripur', 'magura', 'manikganj', 'meherpur', 'moulvibazar', 'munshiganj', 'mymensingh',
    'naogaon', 'narail', 'narayanganj', 'narsingdi', 'natore', 'netrakona', 'nilphamari', 'noakhali',
    'pabna', 'panchagarh', 'patuakhali', 'pirojpur', 'rajbari', 'rajshahi', 'rangamati', 'rangpur',
    'satkhira', 'shariatpur', 'sherpur', 'sirajganj', 'sunamganj', 'sylhet', 'tangail', 'thakurgaon'
  )),
  created_at timestamptz not null default now(),
  primary key (user_id, district)
);

revoke all on public.visited_districts from anon, authenticated;
grant select, insert (district), delete on public.visited_districts to authenticated;

-- Private to each user.
alter table public.visited_districts enable row level security;
drop policy if exists "Own visited districts" on public.visited_districts;
create policy "Own visited districts" on public.visited_districts for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (select private.is_active()));

commit;

-- Makes the new table available to the website immediately.
notify pgrst, 'reload schema';

select 'My map is ready' as result;
