-- Security fix (Supabase advisor, Dec 2026): two public objects readable without login.

-- 1. followup_candidates exposed client names, emails, phones and notes to anyone with the
--    public key, because a view runs as its owner and skips RLS. Make it respect the caller's RLS
--    (staff can still read clients; anon and sales reps cannot) and remove anon access outright.
alter view public.followup_candidates set (security_invoker = true);
revoke all on public.followup_candidates from anon;

-- 2. house_dates had no RLS at all. Lock it to admins.
alter table public.house_dates enable row level security;
revoke all on public.house_dates from anon;
drop policy if exists "house_dates admin only" on public.house_dates;
create policy "house_dates admin only" on public.house_dates for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
