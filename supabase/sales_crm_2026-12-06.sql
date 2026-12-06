-- Kinetic Portal: Sales CRM for Velocity Partners (2026-12-06)
-- Additive only. Safe to run more than once. Paste into Supabase SQL editor
-- for project "Kinetic Portal" (anmatvjnskcbgsosxwol) and click Run.

-- 1. Who is on the sales team. Sales reps keep role = 'staff' (so existing
--    is_staff() RLS lets them work the Lead Bank and Pipeline) and get
--    team = 'sales', which switches the portal to the sales-only view.
alter table public.profiles add column if not exists team text;

-- 2. Lead Bank: ownership + follow-up tracking.
alter table public.lead_bank add column if not exists owner_id uuid references public.profiles(id);
alter table public.lead_bank add column if not exists claimed_at timestamptz;
alter table public.lead_bank add column if not exists last_touch_at timestamptz;
alter table public.lead_bank add column if not exists next_follow_up date;
alter table public.lead_bank add column if not exists touch_count integer not null default 0;
create index if not exists lead_bank_owner_idx on public.lead_bank(owner_id);
create index if not exists lead_bank_follow_idx on public.lead_bank(next_follow_up);

-- 3. Sales Pipeline: ownership, next step, link back to the lead.
alter table public.sales_deals add column if not exists owner_id uuid references public.profiles(id);
alter table public.sales_deals add column if not exists lead_bank_id uuid references public.lead_bank(id);
alter table public.sales_deals add column if not exists next_step text;
alter table public.sales_deals add column if not exists next_step_date date;
alter table public.sales_deals add column if not exists closed_at timestamptz;
alter table public.sales_deals add column if not exists lost_reason text;
alter table public.sales_deals add column if not exists tier_at_close integer;
create index if not exists sales_deals_owner_idx on public.sales_deals(owner_id);

-- 4. Activity log: every call, email, text, DM and note.
create table if not exists public.sales_activities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) default auth.uid(),
  lead_bank_id uuid references public.lead_bank(id),
  deal_id uuid references public.sales_deals(id),
  kind text not null,          -- call | email | text | dm | meeting | note
  outcome text,                -- no_answer | voicemail | conversation | not_interested | call_booked | sent | replied | ...
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists sales_activities_owner_idx on public.sales_activities(owner_id, created_at desc);
create index if not exists sales_activities_lead_idx on public.sales_activities(lead_bank_id);
create index if not exists sales_activities_deal_idx on public.sales_activities(deal_id);
alter table public.sales_activities enable row level security;
drop policy if exists sales_activities_staff on public.sales_activities;
create policy sales_activities_staff on public.sales_activities
  for all using (public.is_staff()) with check (public.is_staff());

-- 5. Sales Academy progress (lessons, quiz scores, role play sign offs).
create table if not exists public.training_progress (
  user_id uuid not null references public.profiles(id) default auth.uid(),
  lesson_id text not null,
  completed_at timestamptz not null default now(),
  quiz_score integer,
  signed_off_by uuid references public.profiles(id),
  primary key (user_id, lesson_id)
);
alter table public.training_progress enable row level security;
drop policy if exists training_progress_own on public.training_progress;
create policy training_progress_own on public.training_progress
  for all using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- 6. Let staff (sales reps) see the internal team's names, so owner names,
--    the scoreboard and "notify Craig" work. Client profiles stay hidden.
--    (Applied 2026-12-06.)
-- create policy staff_read_team on public.profiles
--   for select using (public.is_staff() and role in ('admin','staff'));
