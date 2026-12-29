-- Questions to the team about a destination, with answers and attached trip plans.
-- Run after 23_why_visit.sql. Safe to run more than once. Existing questions are kept.

begin;

create table if not exists public.questions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  destination_id bigint references public.destinations (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'working', 'answered', 'closed')),
  user_unread boolean not null default false, -- there is an answer that the user has not opened
  wants_plan boolean not null default false,
  start_point text check (char_length(start_point) <= 40),
  start_date date,
  days integer check (days between 1 and 60),
  travelers integer check (travelers between 1 and 50),
  budget_bdt integer check (budget_bdt between 1 and 10000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists questions_user_idx on public.questions (user_id, updated_at desc);
create index if not exists questions_status_idx on public.questions (status, updated_at);
create index if not exists questions_destination_idx on public.questions (destination_id);

create table if not exists public.question_messages (
  id bigint generated always as identity primary key,
  question_id bigint not null references public.questions (id) on delete cascade,
  from_team boolean not null,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  plan jsonb, -- the attached trip, exactly as it was when the admin sent it
  created_at timestamptz not null default now()
);
create index if not exists question_messages_question_idx on public.question_messages (question_id, id);

-- Users read their own questions and admins read all. Every change goes through the functions below.
revoke all on public.questions, public.question_messages from anon, authenticated;
grant select on public.questions, public.question_messages to authenticated;
alter table public.questions enable row level security;
alter table public.question_messages enable row level security;

drop policy if exists "Own questions" on public.questions;
create policy "Own questions" on public.questions for select to authenticated
  using ((user_id = (select auth.uid()) and (select private.is_active())) or (select private.is_admin()));
drop policy if exists "Messages of own questions" on public.question_messages;
create policy "Messages of own questions" on public.question_messages for select to authenticated
  using (exists (select 1 from public.questions q where q.id = question_id)); -- limited by the policy above

-- A new question, or another message in one of the user's own questions when p_question is set.
create or replace function public.send_question(
  p_question bigint, p_destination bigint, p_body text, p_wants_plan boolean default false,
  p_start_point text default null, p_start_date date default null,
  p_days integer default null, p_travelers integer default null, p_budget integer default null
) returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  question bigint := p_question;
begin
  if not private.is_active() then
    raise exception 'Please log in first' using errcode = 'insufficient_privilege';
  end if;
  if (select count(*) from public.question_messages m join public.questions q on q.id = m.question_id
      where q.user_id = auth.uid() and not m.from_team and m.created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too_many_messages';
  end if;

  if question is null then
    if (select count(*) from public.questions
        where user_id = auth.uid() and status in ('pending', 'working')) >= 5 then
      raise exception 'too_many_questions';
    end if;
    if not exists (select 1 from public.destinations where id = p_destination and is_published) then
      raise exception 'unknown_place';
    end if;
    insert into public.questions (user_id, destination_id) values (auth.uid(), p_destination) returning id into question;
  else
    update public.questions set status = 'pending', updated_at = now() where id = question and user_id = auth.uid();
    if not found then raise exception 'unknown_question'; end if;
  end if;

  if p_wants_plan then
    update public.questions set wants_plan = true, start_point = p_start_point, start_date = p_start_date,
      days = p_days, travelers = p_travelers, budget_bdt = p_budget where id = question;
  end if;
  insert into public.question_messages (question_id, from_team, body) values (question, false, p_body);
  return question;
end;
$$;

-- An admin's answer. p_trip is one of the admin's own trips, and a copy of it is attached.
create or replace function public.answer_question(p_question bigint, p_body text, p_trip bigint default null) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  copy jsonb;
begin
  if not private.is_admin() then
    raise exception 'Admins only' using errcode = 'insufficient_privilege';
  end if;
  if p_trip is not null then
    select jsonb_build_object(
      'title', i.title, 'start_date', i.start_date, 'start_point', i.start_point, 'days', i.days, 'travelers', i.travelers,
      'transport_mode', i.transport_mode, 'accommodation_type', i.accommodation_type, 'travel_style', i.travel_style,
      'items', (
        select jsonb_agg(jsonb_build_object(
          'id', t.id, 'day_number', t.day_number, 'position', t.position, 'note', t.note, 'destination_id', t.destination_id
        ))
        from public.itinerary_items t where t.itinerary_id = i.id
      )
    ) into copy
    from public.itineraries i
    where i.id = p_trip and i.user_id = auth.uid()
      and exists (select 1 from public.itinerary_items t where t.itinerary_id = i.id);
    if copy is null then raise exception 'unusable_trip'; end if;
  end if;

  update public.questions set status = 'answered', user_unread = true, updated_at = now() where id = p_question;
  if not found then raise exception 'unknown_question'; end if;
  insert into public.question_messages (question_id, from_team, body, plan) values (p_question, true, p_body, copy);
end;
$$;

-- working: an admin has started on it. closed: the user or an admin has finished with it. read: the user has seen the answer.
create or replace function public.mark_question(p_question bigint, p_change text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_active() then
    raise exception 'Please log in first' using errcode = 'insufficient_privilege';
  end if;
  if p_change = 'working' then
    update public.questions set status = 'working', updated_at = now()
      where id = p_question and status = 'pending' and private.is_admin();
  elsif p_change = 'closed' then
    update public.questions set status = 'closed', updated_at = now()
      where id = p_question and status <> 'closed' and (user_id = auth.uid() or private.is_admin());
  elsif p_change = 'read' then
    update public.questions set user_unread = false where id = p_question and user_id = auth.uid() and user_unread;
  else
    raise exception 'Unknown change' using errcode = 'invalid_parameter_value';
  end if;
  return found;
end;
$$;

-- Users can delete their own questions, with every message in them.
create or replace function public.delete_question(p_question bigint) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_active() then
    raise exception 'Please log in first' using errcode = 'insufficient_privilege';
  end if;
  delete from public.questions where id = p_question and user_id = auth.uid();
  return found;
end;
$$;

revoke execute on function public.send_question(bigint, bigint, text, boolean, text, date, integer, integer, integer) from public, anon;
revoke execute on function public.answer_question(bigint, text, bigint) from public, anon;
revoke execute on function public.mark_question(bigint, text) from public, anon;
revoke execute on function public.delete_question(bigint) from public, anon;
grant execute on function public.send_question(bigint, bigint, text, boolean, text, date, integer, integer, integer) to authenticated;
grant execute on function public.answer_question(bigint, text, bigint) to authenticated;
grant execute on function public.mark_question(bigint, text) to authenticated;
grant execute on function public.delete_question(bigint) to authenticated;

commit;

-- Makes the new tables available to the website immediately.
notify pgrst, 'reload schema';

select 'Questions are ready' as result;
