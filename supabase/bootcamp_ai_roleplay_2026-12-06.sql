-- AI role plays: reps practice with an AI business owner; the AI grades on the same 1 to 5 scorecard.
create table if not exists public.training_roleplay_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  rp_id text not null references public.training_schedule(item_id) on delete cascade,
  persona jsonb not null default '{}'::jsonb,
  transcript jsonb not null default '[]'::jsonb,
  status text not null default 'open' check (status in ('open', 'graded', 'abandoned')),
  scores jsonb,
  feedback jsonb,
  avg numeric,
  passed boolean,
  created_at timestamptz not null default now(),
  graded_at timestamptz
);
create index if not exists training_roleplay_sessions_user on public.training_roleplay_sessions (user_id, rp_id, created_at desc);
alter table public.training_roleplay_sessions enable row level security;
drop policy if exists "own or admin read roleplay sessions" on public.training_roleplay_sessions;
create policy "own or admin read roleplay sessions" on public.training_roleplay_sessions
  for select using (user_id = auth.uid() or public.is_admin());
-- No insert/update policies: only the roleplay edge function (service role) writes here.

alter table public.training_roleplay_grades add column if not exists session_id uuid references public.training_roleplay_sessions(id) on delete set null;

-- Called only by the edge function with the service role, after the AI grades a session.
create or replace function public.record_ai_roleplay_grade(p_session uuid, p_scores jsonb, p_feedback jsonb, p_notes text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.training_roleplay_sessions; cfg public.training_settings; a numeric; lo int; ok boolean;
begin
  if coalesce(current_setting('request.jwt.claims', true)::jsonb ->> 'role', '') <> 'service_role' then
    raise exception 'Not allowed';
  end if;
  select * into s from public.training_roleplay_sessions where id = p_session for update;
  if not found or s.status <> 'open' then raise exception 'Session is not open'; end if;
  select * into cfg from public.training_settings where id = 1;
  select avg(v::int), min(v::int) into a, lo from jsonb_array_elements_text(p_scores) v;
  ok := a >= cfg.roleplay_pass_avg and lo >= cfg.roleplay_min;
  update public.training_roleplay_sessions
    set status = 'graded', scores = p_scores, feedback = p_feedback, avg = round(a, 2), passed = ok, graded_at = now()
    where id = p_session;
  insert into public.training_roleplay_grades (user_id, rp_id, scores, avg, passed, notes, graded_by, session_id)
    values (s.user_id, s.rp_id, p_scores, round(a, 2), ok, nullif(trim(p_notes), ''), null, p_session);
  if ok then
    insert into public.training_progress (user_id, lesson_id, quiz_score, completed_at)
      values (s.user_id, s.rp_id, round(a * 20), now())
      on conflict (user_id, lesson_id) do update set quiz_score = greatest(public.training_progress.quiz_score, excluded.quiz_score);
  end if;
  insert into public.notifications (user_id, title, body, kind, link)
    values (s.user_id, case when ok then 'Role play passed' else 'Role play: not yet' end,
      'Average ' || round(a, 1) || ' of 5. ' || case when ok then 'Nice work.' else 'Read the feedback and try again tomorrow.' end, 'sales', '/academy');
  -- Let Craig see every AI graded role play.
  insert into public.notifications (user_id, title, body, kind, link)
    select p.id, 'AI role play graded',
      coalesce((select name from public.profiles where id = s.user_id), 'A rep') || ': ' || s.rp_id || ', ' || round(a, 1) || ' of 5, ' || case when ok then 'passed' else 'not yet' end,
      'sales', '/academy'
    from public.profiles p where p.role = 'admin' and not coalesce(p.demo_view_only, false);
  if ok and public.sales_rep_certified(s.user_id) then
    insert into public.notifications (user_id, title, body, kind, link)
      values (s.user_id, 'You are certified', 'Boot Camp is done. The Lead Bank is unlocked. Go claim your first 10 leads.', 'sales', '/lead-bank');
  end if;
  return jsonb_build_object('avg', round(a, 2), 'min', lo, 'passed', ok);
end $$;
revoke all on function public.record_ai_roleplay_grade(uuid, jsonb, jsonb, text) from public, anon, authenticated;
grant execute on function public.record_ai_roleplay_grade(uuid, jsonb, jsonb, text) to service_role;

-- Reps must not read the persona (it holds the owner's private facts and the system prompt).
revoke select on public.training_roleplay_sessions from anon, authenticated;
grant select (id, user_id, rp_id, transcript, status, scores, feedback, avg, passed, created_at, graded_at)
  on public.training_roleplay_sessions to authenticated;
