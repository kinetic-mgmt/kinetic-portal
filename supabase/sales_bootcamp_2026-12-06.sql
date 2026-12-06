-- Kinetic Sales Boot Camp (2026-12-06)
-- A 10 day, gated certification. Everything that matters is enforced here,
-- not in the browser:
--   * quiz answer keys live only in training_questions (reps cannot read it)
--   * submit_quiz() grades on the server, 90 percent to pass
--   * a failed quiz, drill or exam locks until the next day (Eastern time)
--   * days unlock in order, one calendar day after the previous day is done
--   * the final exam is timed on the server
--   * Craig grades role plays on a scorecard and approves written assignments
--   * reps cannot claim, add or work leads until sales_rep_certified()
-- Content and answer keys are seeded by bootcamp_seed.sql, generated from a
-- PRIVATE folder outside this repo (this repo is public). Never commit keys here.

begin;

-- 1. Tables ------------------------------------------------------------------
create table if not exists public.training_settings (
  id int primary key default 1 check (id = 1),
  pass_score int not null default 90,
  exam_minutes int not null default 35,
  roleplay_pass_avg numeric not null default 4.0,
  roleplay_min int not null default 3
);
insert into public.training_settings (id) values (1) on conflict do nothing;

create table if not exists public.training_schedule (
  item_id text primary key,
  day int not null,
  kind text not null check (kind in ('lesson', 'drill', 'assignment', 'exam', 'roleplay')),
  ord int not null,
  min_chars int
);

create table if not exists public.training_questions (
  item_id text not null,
  idx int not null,
  q text not null,
  options jsonb not null,
  answer int not null,
  why text,
  primary key (item_id, idx)
);

create table if not exists public.training_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_id text not null,
  score int not null,
  passed boolean not null,
  answers jsonb,
  created_at timestamptz not null default now()
);
create index if not exists training_attempts_user_item on public.training_attempts (user_id, item_id, created_at desc);

create table if not exists public.training_exam_starts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  question_order int[] not null
);

create table if not exists public.training_submissions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_id text not null,
  body text not null,
  status text not null default 'submitted' check (status in ('submitted', 'approved', 'redo')),
  feedback text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id),
  primary key (user_id, item_id)
);

create table if not exists public.training_roleplay_grades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  rp_id text not null,
  scores jsonb not null,
  avg numeric not null,
  passed boolean not null,
  notes text,
  graded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 2. Row level security ---------------------------------------------------------
alter table public.training_settings enable row level security;
alter table public.training_schedule enable row level security;
alter table public.training_questions enable row level security;
alter table public.training_attempts enable row level security;
alter table public.training_exam_starts enable row level security;
alter table public.training_submissions enable row level security;
alter table public.training_roleplay_grades enable row level security;

drop policy if exists training_settings_read on public.training_settings;
create policy training_settings_read on public.training_settings for select using (public.is_sales_rep() or public.is_admin());
drop policy if exists training_settings_admin on public.training_settings;
create policy training_settings_admin on public.training_settings for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists training_schedule_read on public.training_schedule;
create policy training_schedule_read on public.training_schedule for select using (public.is_sales_rep() or public.is_admin());
drop policy if exists training_schedule_admin on public.training_schedule;
create policy training_schedule_admin on public.training_schedule for all using (public.is_admin()) with check (public.is_admin());

-- answer keys: admins only
drop policy if exists training_questions_admin on public.training_questions;
create policy training_questions_admin on public.training_questions for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists training_attempts_read on public.training_attempts;
create policy training_attempts_read on public.training_attempts for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists training_exam_starts_read on public.training_exam_starts;
create policy training_exam_starts_read on public.training_exam_starts for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists training_submissions_read on public.training_submissions;
create policy training_submissions_read on public.training_submissions for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists training_submissions_admin on public.training_submissions;
create policy training_submissions_admin on public.training_submissions for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists training_roleplay_grades_read on public.training_roleplay_grades;
create policy training_roleplay_grades_read on public.training_roleplay_grades for select using (user_id = auth.uid() or public.is_admin());

-- Progress can no longer be written from the browser by a rep.
drop policy if exists training_progress_own on public.training_progress;
drop policy if exists training_progress_read on public.training_progress;
create policy training_progress_read on public.training_progress for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists training_progress_admin on public.training_progress;
create policy training_progress_admin on public.training_progress for all using (public.is_admin()) with check (public.is_admin());

-- 3. Helpers --------------------------------------------------------------------
create or replace function public.et_today() returns date
language sql stable as $$ select (now() at time zone 'America/New_York')::date $$;

create or replace function public.et_tomorrow_start() returns timestamptz
language sql stable as $$ select ((public.et_today() + 1)::timestamp at time zone 'America/New_York') $$;

create or replace function public.notify_admins(p_title text, p_body text, p_link text default '/academy')
returns void language sql security definer set search_path to 'public' as $$
  insert into public.notifications (user_id, title, body, kind, link)
  select id, p_title, p_body, 'sales', p_link from public.profiles
  where role = 'admin' and coalesce(demo_view_only, false) = false;
$$;

-- Status of every Boot Camp item for one person.
create or replace function public.bootcamp_items(p_uid uuid)
returns table (
  item_id text, day int, kind text, ord int, min_chars int,
  done boolean, done_at timestamptz, score int,
  sub_status text, feedback text, attempts int, last_fail_at timestamptz,
  unlocked boolean, retry_at timestamptz
)
language sql stable security definer set search_path to 'public' as $$
  with bypass as (
    select exists (select 1 from public.profiles where id = p_uid and role = 'admin') as yes
  ),
  base as (
    select s.item_id, s.day, s.kind, s.ord, s.min_chars,
      p.completed_at, p.quiz_score,
      sb.status as sub_status, sb.feedback, sb.submitted_at,
      coalesce(a.n, 0)::int as attempts, a.last_fail,
      case when s.kind = 'assignment' then coalesce(sb.status in ('submitted', 'approved'), false)
           else p.completed_at is not null end as done
    from public.training_schedule s
    left join public.training_progress p on p.user_id = p_uid and p.lesson_id = s.item_id
    left join public.training_submissions sb on sb.user_id = p_uid and sb.item_id = s.item_id
    left join lateral (
      select count(*) as n, max(created_at) filter (where not passed) as last_fail
      from public.training_attempts t where t.user_id = p_uid and t.item_id = s.item_id
    ) a on true
  ),
  base2 as (
    select *, case when kind = 'assignment' then submitted_at else completed_at end as done_at from base
  ),
  days as (
    select d.day,
      bool_and(d.done) filter (where d.kind <> 'roleplay') as complete,
      max(d.done_at) filter (where d.kind <> 'roleplay') as finished_at
    from base2 d group by d.day
  ),
  days2 as (
    select day, complete, finished_at,
      lag(complete) over (order by day) as prev_complete,
      lag(finished_at) over (order by day) as prev_finished
    from days
  ),
  gated as (
    select b.*,
      (d.day = (select min(day) from days)
        or (d.prev_complete and (d.prev_finished at time zone 'America/New_York')::date < public.et_today())) as day_open,
      coalesce(bool_and(case when b.kind = 'roleplay' then true else b.done end)
        over (partition by b.day order by b.ord rows between unbounded preceding and 1 preceding), true) as earlier_done
    from base2 b join days2 d on d.day = b.day
  )
  select g.item_id, g.day, g.kind, g.ord, g.min_chars,
    g.done, g.done_at, g.quiz_score, g.sub_status, g.feedback, g.attempts, g.last_fail,
    ((select yes from bypass) or (g.day_open and (g.kind = 'roleplay' or g.earlier_done))) as unlocked,
    case when not (select yes from bypass) and not g.done and g.last_fail is not null
              and (g.last_fail at time zone 'America/New_York')::date = public.et_today()
         then public.et_tomorrow_start() end as retry_at
  from gated g
  order by g.day, g.ord;
$$;

create or replace function public.sales_rep_certified(p_uid uuid default null) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.training_schedule)
     and not exists (
       select 1 from public.bootcamp_items(coalesce(p_uid, auth.uid())) i
       where not i.done or (i.kind = 'assignment' and i.sub_status <> 'approved')
     );
$$;

create or replace function public.bootcamp_status(p_user uuid default null) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare uid uuid := coalesce(p_user, auth.uid());
begin
  if uid is null or (uid <> auth.uid() and not public.is_admin()) then
    raise exception 'Not allowed';
  end if;
  return jsonb_build_object(
    'items', coalesce((select jsonb_agg(to_jsonb(i)) from public.bootcamp_items(uid) i), '[]'::jsonb),
    'certified', public.sales_rep_certified(uid),
    'exam_started_at', (select started_at from public.training_exam_starts where user_id = uid),
    'settings', (select to_jsonb(s) - 'id' from public.training_settings s where id = 1)
  );
end $$;

-- 4. Quizzes, drills and the final exam ---------------------------------------------
create or replace function public.bootcamp_check_open(p_uid uuid, p_item text, p_kinds text[])
returns public.training_schedule language plpgsql stable security definer set search_path to 'public' as $$
declare s public.training_schedule; i record;
begin
  if not (public.is_sales_rep() or public.is_admin()) then raise exception 'Not allowed'; end if;
  select * into s from public.training_schedule where item_id = p_item;
  if not found or not (s.kind = any(p_kinds)) then raise exception 'Unknown item %', p_item; end if;
  select * into i from public.bootcamp_items(p_uid) b where b.item_id = p_item;
  if not i.unlocked then raise exception 'This is locked. Finish the earlier steps first.'; end if;
  if i.retry_at is not null then
    raise exception 'Locked until tomorrow. Review the lesson and try again after %.',
      to_char(i.retry_at at time zone 'America/New_York', 'Mon DD');
  end if;
  return s;
end $$;

create or replace function public.get_quiz(p_item text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare s public.training_schedule; st public.training_exam_starts; ord int[];
begin
  s := public.bootcamp_check_open(auth.uid(), p_item, array['lesson', 'drill', 'exam']);
  if s.kind = 'exam' then
    select * into st from public.training_exam_starts where user_id = auth.uid();
    if not found then raise exception 'Start the exam first.'; end if;
    ord := st.question_order;
    return jsonb_build_object(
      'started_at', st.started_at,
      'ends_at', st.started_at + make_interval(mins => (select exam_minutes from public.training_settings where id = 1)),
      'questions', (select jsonb_agg(jsonb_build_object('idx', q.idx, 'q', q.q, 'options', q.options) order by array_position(ord, q.idx))
                    from public.training_questions q where q.item_id = p_item));
  end if;
  return jsonb_build_object('questions',
    (select jsonb_agg(jsonb_build_object('idx', q.idx, 'q', q.q, 'options', q.options) order by q.idx)
     from public.training_questions q where q.item_id = p_item));
end $$;

create or replace function public.start_exam() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare st public.training_exam_starts; mins int := (select exam_minutes from public.training_settings where id = 1);
begin
  select * into st from public.training_exam_starts where user_id = auth.uid();
  if found then
    if now() <= st.started_at + make_interval(mins => mins + 2) then
      return jsonb_build_object('started_at', st.started_at);
    end if;
    -- time ran out without a submission: that is a failed attempt
    insert into public.training_attempts (user_id, item_id, score, passed, answers)
      values (auth.uid(), 'final_exam', 0, false, '{"timed_out": true}'::jsonb);
    delete from public.training_exam_starts where user_id = auth.uid();
    perform public.notify_admins('Final exam timed out', (select coalesce(name, email) from public.profiles where id = auth.uid()) || ' ran out of time on the final exam.');
    return jsonb_build_object('timed_out', true);
  end if;
  perform public.bootcamp_check_open(auth.uid(), 'final_exam', array['exam']);
  insert into public.training_exam_starts (user_id, question_order)
    values (auth.uid(), (select array_agg(idx order by random()) from public.training_questions where item_id = 'final_exam'))
    returning * into st;
  return jsonb_build_object('started_at', st.started_at);
end $$;

create or replace function public.submit_quiz(p_item text, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare
  s public.training_schedule;
  cfg public.training_settings;
  st public.training_exam_starts;
  total int; correct int; score int; passed boolean;
  results jsonb; who text; was_certified boolean;
begin
  select * into cfg from public.training_settings where id = 1;
  s := public.bootcamp_check_open(auth.uid(), p_item, array['lesson', 'drill', 'exam']);
  who := (select coalesce(name, email) from public.profiles where id = auth.uid());
  was_certified := public.sales_rep_certified(auth.uid());

  if s.kind = 'exam' then
    select * into st from public.training_exam_starts where user_id = auth.uid();
    if not found then raise exception 'Start the exam first.'; end if;
    delete from public.training_exam_starts where user_id = auth.uid();
    if now() > st.started_at + make_interval(mins => cfg.exam_minutes + 2) then
      insert into public.training_attempts (user_id, item_id, score, passed, answers)
        values (auth.uid(), p_item, 0, false, p_answers || '{"timed_out": true}'::jsonb);
      perform public.notify_admins('Final exam timed out', who || ' ran out of time on the final exam.');
      return jsonb_build_object('score', 0, 'passed', false, 'timed_out', true, 'retry_at', public.et_tomorrow_start());
    end if;
  end if;

  select count(*), count(*) filter (where (p_answers ->> q.idx::text)::int = q.answer)
    into total, correct
    from public.training_questions q where q.item_id = p_item;
  if total = 0 then raise exception 'No questions for %', p_item; end if;
  score := round(100.0 * correct / total);
  passed := score >= cfg.pass_score;

  insert into public.training_attempts (user_id, item_id, score, passed, answers)
    values (auth.uid(), p_item, score, passed, p_answers);

  if passed then
    insert into public.training_progress (user_id, lesson_id, quiz_score, completed_at)
      values (auth.uid(), p_item, score, now())
      on conflict (user_id, lesson_id) do update set quiz_score = greatest(public.training_progress.quiz_score, excluded.quiz_score);
  end if;

  -- passed: show every answer and why. failed: only which ones were wrong.
  select jsonb_agg(jsonb_build_object(
      'idx', q.idx,
      'correct', (p_answers ->> q.idx::text)::int is not distinct from q.answer,
      'answer', case when passed then q.answer end,
      'why', case when passed then q.why end) order by q.idx)
    into results from public.training_questions q where q.item_id = p_item;

  if s.kind = 'exam' then
    perform public.notify_admins(
      case when passed then 'Final exam passed' else 'Final exam failed' end,
      who || ' scored ' || score || ' percent on the final exam.');
  end if;
  if passed and not was_certified and public.sales_rep_certified(auth.uid()) then
    perform public.notify_admins('Rep certified', who || ' finished Boot Camp and is certified. The Lead Bank is unlocked.');
    insert into public.notifications (user_id, title, body, kind, link)
      values (auth.uid(), 'You are certified', 'Boot Camp is done. The Lead Bank is unlocked. Go claim your first 10 leads.', 'sales', '/lead-bank');
  end if;

  return jsonb_build_object(
    'score', score, 'passed', passed, 'correct', correct, 'total', total, 'results', results,
    'retry_at', case when passed or public.is_admin() then null else public.et_tomorrow_start() end);
end $$;

-- 5. Written assignments -----------------------------------------------------------
create or replace function public.submit_assignment(p_item text, p_body text) returns void
language plpgsql security definer set search_path to 'public' as $$
declare s public.training_schedule; cur text;
begin
  s := public.bootcamp_check_open(auth.uid(), p_item, array['assignment']);
  if length(trim(coalesce(p_body, ''))) < coalesce(s.min_chars, 200) then
    raise exception 'Too short. Write at least % characters.', coalesce(s.min_chars, 200);
  end if;
  select status into cur from public.training_submissions where user_id = auth.uid() and item_id = p_item;
  if cur = 'approved' then raise exception 'Already approved.'; end if;
  insert into public.training_submissions (user_id, item_id, body, status, feedback, submitted_at, reviewed_at, reviewed_by)
    values (auth.uid(), p_item, trim(p_body), 'submitted', null, now(), null, null)
    on conflict (user_id, item_id) do update
      set body = excluded.body, status = 'submitted', submitted_at = now(), reviewed_at = null, reviewed_by = null;
  perform public.notify_admins('Boot Camp assignment to review',
    (select coalesce(name, email) from public.profiles where id = auth.uid()) || ' turned in Day ' || s.day || '.');
end $$;

create or replace function public.review_assignment(p_user uuid, p_item text, p_status text, p_feedback text)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_admin() then raise exception 'Only Craig reviews assignments.'; end if;
  if p_status not in ('approved', 'redo') then raise exception 'Bad status'; end if;
  if p_status = 'redo' and length(trim(coalesce(p_feedback, ''))) = 0 then
    raise exception 'Say what to fix.';
  end if;
  update public.training_submissions
    set status = p_status, feedback = nullif(trim(p_feedback), ''), reviewed_at = now(), reviewed_by = auth.uid()
    where user_id = p_user and item_id = p_item;
  if not found then raise exception 'Nothing turned in yet.'; end if;
  insert into public.notifications (user_id, title, body, kind, link)
    values (p_user,
      case when p_status = 'approved' then 'Assignment approved' else 'Assignment needs a redo' end,
      coalesce(nullif(trim(p_feedback), ''), 'Craig approved your assignment.'), 'sales', '/academy');
  if p_status = 'approved' and public.sales_rep_certified(p_user) then
    insert into public.notifications (user_id, title, body, kind, link)
      values (p_user, 'You are certified', 'Boot Camp is done. The Lead Bank is unlocked. Go claim your first 10 leads.', 'sales', '/lead-bank');
  end if;
end $$;

-- 6. Role play scorecards ------------------------------------------------------------
create or replace function public.grade_roleplay(p_user uuid, p_rp text, p_scores jsonb, p_notes text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare cfg public.training_settings; a numeric; lo int; ok boolean;
begin
  if not public.is_admin() then raise exception 'Only Craig grades role plays.'; end if;
  if not exists (select 1 from public.training_schedule where item_id = p_rp and kind = 'roleplay') then
    raise exception 'Unknown role play';
  end if;
  if jsonb_typeof(p_scores) <> 'array' or jsonb_array_length(p_scores) = 0 then raise exception 'Score every line'; end if;
  select * into cfg from public.training_settings where id = 1;
  select avg(v::int), min(v::int) into a, lo from jsonb_array_elements_text(p_scores) v;
  if lo < 1 or (select max(v::int) from jsonb_array_elements_text(p_scores) v) > 5 then raise exception 'Scores are 1 to 5'; end if;
  ok := a >= cfg.roleplay_pass_avg and lo >= cfg.roleplay_min;
  insert into public.training_roleplay_grades (user_id, rp_id, scores, avg, passed, notes, graded_by)
    values (p_user, p_rp, p_scores, round(a, 2), ok, nullif(trim(p_notes), ''), auth.uid());
  if ok then
    insert into public.training_progress (user_id, lesson_id, quiz_score, completed_at, signed_off_by)
      values (p_user, p_rp, round(a * 20), now(), auth.uid())
      on conflict (user_id, lesson_id) do update set quiz_score = greatest(public.training_progress.quiz_score, excluded.quiz_score), signed_off_by = auth.uid();
  end if;
  insert into public.notifications (user_id, title, body, kind, link)
    values (p_user, case when ok then 'Role play passed' else 'Role play: not yet' end,
      'Average ' || round(a, 1) || ' of 5.' || coalesce(' ' || nullif(trim(p_notes), ''), ''), 'sales', '/academy');
  if ok and public.sales_rep_certified(p_user) then
    insert into public.notifications (user_id, title, body, kind, link)
      values (p_user, 'You are certified', 'Boot Camp is done. The Lead Bank is unlocked. Go claim your first 10 leads.', 'sales', '/lead-bank');
  end if;
  return jsonb_build_object('avg', round(a, 2), 'min', lo, 'passed', ok);
end $$;

-- 7. Function permissions -----------------------------------------------------------
revoke all on function public.bootcamp_items(uuid) from public, anon;
revoke all on function public.bootcamp_check_open(uuid, text, text[]) from public, anon, authenticated;
revoke all on function public.notify_admins(text, text, text) from public, anon, authenticated;
grant execute on function public.bootcamp_status(uuid) to authenticated;
grant execute on function public.sales_rep_certified(uuid) to authenticated;
grant execute on function public.get_quiz(text) to authenticated;
grant execute on function public.start_exam() to authenticated;
grant execute on function public.submit_quiz(text, jsonb) to authenticated;
grant execute on function public.submit_assignment(text, text) to authenticated;
grant execute on function public.review_assignment(uuid, text, text, text) to authenticated;
grant execute on function public.grade_roleplay(uuid, text, jsonb, text) to authenticated;
-- bootcamp_items is only for the functions above; reps call bootcamp_status.
revoke execute on function public.bootcamp_items(uuid) from authenticated;

-- 8. Lead Bank stays locked until certified ----------------------------------------------
drop policy if exists sales_rep_add_lead_bank on public.lead_bank;
create policy sales_rep_add_lead_bank on public.lead_bank for insert
  with check (public.is_sales_rep() and owner_id = auth.uid() and public.sales_rep_certified());
drop policy if exists sales_rep_update_lead_bank on public.lead_bank;
create policy sales_rep_update_lead_bank on public.lead_bank for update
  using (public.is_sales_rep() and public.sales_rep_certified() and (owner_id is null or owner_id = auth.uid()))
  with check (public.is_sales_rep() and public.sales_rep_certified() and (owner_id is null or owner_id = auth.uid()));
drop policy if exists sales_rep_add_deals on public.sales_deals;
create policy sales_rep_add_deals on public.sales_deals for insert
  with check (public.is_sales_rep() and owner_id = auth.uid() and public.sales_rep_certified());
drop policy if exists sales_rep_add_activities on public.sales_activities;
create policy sales_rep_add_activities on public.sales_activities for insert
  with check (public.is_sales_rep() and owner_id = auth.uid() and public.sales_rep_certified()
              and ((client_id is null) or public.owns_client(client_id)));

commit;
