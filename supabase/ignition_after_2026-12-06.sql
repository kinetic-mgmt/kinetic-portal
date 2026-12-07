-- After Ignition: Ask Kinetic log and the weekly practice role play.

-- 1. Ask Kinetic: every question and answer, so Craig can see what reps ask.
create table if not exists public.ask_kinetic_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  question text not null,
  answer text not null,
  created_at timestamptz not null default now()
);
create index if not exists ask_kinetic_log_user_idx on public.ask_kinetic_log (user_id, created_at desc);
alter table public.ask_kinetic_log enable row level security;
drop policy if exists "ask_kinetic_log read own or admin" on public.ask_kinetic_log;
create policy "ask_kinetic_log read own or admin" on public.ask_kinetic_log for select to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
-- Inserts come only from the roleplay edge function (service role).

-- 2. Weekly practice: one role play a week for certified reps. A role play whose latest grade
-- did not pass comes first, then the one practiced least recently. The pick is fixed for the
-- week (Monday, Eastern time) because it only looks at grades from before the week started.
create or replace function public.weekly_practice()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  uid uuid := auth.uid();
  ws timestamptz;
  pick text;
  tries int;
  best numeric;
  ok boolean;
begin
  if uid is null or not public.sales_rep_certified(uid) then
    return null;
  end if;
  ws := date_trunc('week', now() at time zone 'America/New_York') at time zone 'America/New_York';
  select r.item_id into pick
  from public.training_schedule r
  left join lateral (
    select g.passed, g.created_at from public.training_roleplay_grades g
    where g.user_id = uid and g.rp_id = r.item_id and g.created_at < ws
    order by g.created_at desc limit 1
  ) lg on true
  where r.kind = 'roleplay' and r.item_id <> 'rp_portal'
  order by (case when lg.passed is false then 0 else 1 end), lg.created_at asc nulls first, md5(r.item_id || to_char(ws, 'IYYY-IW'))
  limit 1;
  select count(*), max(g.avg), bool_or(g.passed) into tries, best, ok
  from public.training_roleplay_grades g
  where g.user_id = uid and g.rp_id = pick and g.created_at >= ws;
  return jsonb_build_object('rp_id', pick, 'week_start', ws, 'tries', tries, 'best_avg', best, 'passed', coalesce(ok, false));
end $$;
revoke all on function public.weekly_practice() from public, anon;
grant execute on function public.weekly_practice() to authenticated;

-- 3. Practice after certification must not send "You are certified" again.
do $$
declare def text;
begin
  def := pg_get_functiondef('public.record_ai_roleplay_grade'::regproc);
  if position('was_cert' in def) = 0 then
    def := replace(def, 'declare s public.training_roleplay_sessions;', 'declare was_cert boolean; s public.training_roleplay_sessions;');
    def := replace(def, '  select * into cfg from public.training_settings where id = 1;',
                        '  was_cert := public.sales_rep_certified(s.user_id);' || chr(10) || '  select * into cfg from public.training_settings where id = 1;');
    def := replace(def, 'if ok and public.sales_rep_certified(s.user_id) then', 'if ok and not was_cert and public.sales_rep_certified(s.user_id) then');
    if position('was_cert := ' in def) = 0 or position('not was_cert' in def) = 0 then
      raise exception 'record_ai_roleplay_grade did not match; not changed';
    end if;
    execute def;
  end if;
end $$;
