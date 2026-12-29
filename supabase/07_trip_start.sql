-- Lets every trip start from a town the user chooses.
-- Run after 06_bookings.sql. Safe to run more than once. Existing trips start from Dhaka.

begin;

-- The website checks the name against its list of towns (src/lib/starts.js).
alter table public.itineraries
  add column if not exists start_point text not null default 'dhaka'
    check (start_point ~ '^[a-z]{2,30}$');

commit;

-- Makes the new column available to the website immediately.
notify pgrst, 'reload schema';

select 'Trip starting points are ready' as result;
