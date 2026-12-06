-- Boot Camp: every day ends with an AI role play.
-- Role plays now unlock only after the rest of the day is done, and the next day
-- opens only once the role play is passed (same cooldown rule as quizzes).
CREATE OR REPLACE FUNCTION public.bootcamp_items(p_uid uuid)
 RETURNS TABLE(item_id text, day integer, kind text, ord integer, min_chars integer, done boolean, done_at timestamp with time zone, score integer, sub_status text, feedback text, attempts integer, last_fail_at timestamp with time zone, unlocked boolean, retry_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
      bool_and(d.done) as complete,
      max(d.done_at) as finished_at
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
      coalesce(bool_and(b.done)
        over (partition by b.day order by b.ord rows between unbounded preceding and 1 preceding), true) as earlier_done
    from base2 b join days2 d on d.day = b.day
  )
  select g.item_id, g.day, g.kind, g.ord, g.min_chars,
    g.done, g.done_at, g.quiz_score, g.sub_status, g.feedback, g.attempts, g.last_fail,
    ((select yes from bypass) or (g.day_open and g.earlier_done)) as unlocked,
    case when not (select yes from bypass) and not g.done and g.last_fail is not null
              and (g.last_fail at time zone 'America/New_York')::date = public.et_today()
         then public.et_tomorrow_start() end as retry_at
  from gated g
  order by g.day, g.ord;
$function$;
