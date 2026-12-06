-- Boot Camp videos: a 'video' item kind with a server timed watch gate, and a private storage bucket.
alter table public.training_schedule drop constraint training_schedule_kind_check;
alter table public.training_schedule add constraint training_schedule_kind_check
  check (kind = any (array['video','lesson','drill','assignment','exam','roleplay']));
alter table public.training_schedule add column if not exists video_seconds int;
alter table public.training_schedule add column if not exists video_path text;

create table if not exists public.training_video_starts (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null references public.training_schedule(item_id) on delete cascade,
  started_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
alter table public.training_video_starts enable row level security;
create policy "admins read video starts" on public.training_video_starts for select using (public.is_admin());

-- Reps and admins can read the schedule's video fields already (training_schedule is readable).

create or replace function public.start_video(p_item text)
returns json language plpgsql security definer set search_path = public as $$
declare s public.training_schedule;
begin
  s := public.bootcamp_check_open(auth.uid(), p_item, array['video']);
  insert into public.training_video_starts (user_id, item_id) values (auth.uid(), p_item)
    on conflict (user_id, item_id) do update set started_at = now();
  return json_build_object('path', s.video_path, 'seconds', s.video_seconds);
end $$;

create or replace function public.complete_video(p_item text)
returns json language plpgsql security definer set search_path = public as $$
declare s public.training_schedule; st timestamptz;
begin
  s := public.bootcamp_check_open(auth.uid(), p_item, array['video']);
  select started_at into st from public.training_video_starts where user_id = auth.uid() and item_id = p_item;
  if st is null then raise exception 'Start the video first.'; end if;
  if now() < st + make_interval(secs => greatest(coalesce(s.video_seconds, 0) * 0.9 - 5, 0)) then
    raise exception 'Watch the whole video to continue.';
  end if;
  insert into public.training_progress (user_id, lesson_id, completed_at)
    values (auth.uid(), p_item, now())
    on conflict (user_id, lesson_id) do update set completed_at = coalesce(public.training_progress.completed_at, excluded.completed_at);
  return json_build_object('ok', true);
end $$;

revoke all on function public.start_video(text) from public, anon;
revoke all on function public.complete_video(text) from public, anon;
grant execute on function public.start_video(text) to authenticated;
grant execute on function public.complete_video(text) to authenticated;

insert into storage.buckets (id, name, public) values ('bootcamp-videos', 'bootcamp-videos', false)
  on conflict (id) do nothing;
create policy "reps and admins watch bootcamp videos" on storage.objects for select
  using (bucket_id = 'bootcamp-videos' and (public.is_sales_rep() or public.is_admin()));
