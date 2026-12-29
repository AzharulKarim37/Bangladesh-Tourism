-- Details about the team, for the About, Contact, Privacy and Terms pages. Admins edit them on the website.
-- Run after 15_real_budgets.sql. Safe to run more than once: details that are already filled in are kept.

begin;

-- Always exactly one row. Empty details show a marked blank on the pages.
create table if not exists public.site_details (
  id smallint primary key default 1 check (id = 1),
  team text check (char_length(team) <= 120),
  members text check (char_length(members) <= 1000), -- one name per line
  university text check (char_length(university) <= 160),
  department text check (char_length(department) <= 160),
  email text check (char_length(email) <= 254),
  phone text check (char_length(phone) <= 30),
  address text check (char_length(address) <= 255),
  about_text text check (char_length(about_text) <= 5000),
  contact_text text check (char_length(contact_text) <= 5000),
  privacy_text text check (char_length(privacy_text) <= 5000),
  terms_text text check (char_length(terms_text) <= 5000),
  policies_changed_on date not null default '2026-12-26'
);
insert into public.site_details (id) values (1) on conflict do nothing;

-- Everyone may read the details, and only admins may change them.
revoke all on public.site_details from anon, authenticated;
grant select on public.site_details to anon, authenticated;
grant update on public.site_details to authenticated;

alter table public.site_details enable row level security;
drop policy if exists "Read" on public.site_details;
create policy "Read" on public.site_details for select to anon, authenticated using (true);
drop policy if exists "Admin update" on public.site_details;
create policy "Admin update" on public.site_details for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

commit;

-- Makes the new table available to the website immediately.
notify pgrst, 'reload schema';

select 'Site details are ready' as result;
