-- Kinetic Portal: lock sales reps to sales data only (2026-12-06)
-- Reps = profiles with role 'staff' AND team 'sales'.
-- After this, reps can reach ONLY: lead_bank, sales_deals (their own),
-- sales_activities, training_progress (their own), team names on profiles,
-- and notifications to admins. Every other table that uses is_staff()
-- (clients, bookings, content, tasks, sponsors, app_settings, media storage...)
-- is closed to them automatically.

begin;

-- 1. Helpers ---------------------------------------------------------------
create or replace function public.is_sales_rep() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'staff' and team = 'sales');
$$;

-- is_staff() now means the internal ops team, NOT sales reps.
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'staff') and coalesce(team, '') <> 'sales'
  );
$$;

-- 2. Nobody but an admin can change their own role, team, client link or demo flag.
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role
       or new.team is distinct from old.team
       or new.client_id is distinct from old.client_id
       or new.demo_view_only is distinct from old.demo_view_only then
      raise exception 'Only an admin can change role, team, client or demo settings.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.profiles_guard();

-- 3. Profiles: reps can see the internal team's names (not clients).
drop policy if exists staff_read_team on public.profiles;
create policy staff_read_team on public.profiles for select
  using ((public.is_staff() or public.is_sales_rep()) and role in ('admin', 'staff'));

-- 4. Lead Bank: reps see every lead, change only unclaimed or their own.
drop policy if exists sales_rep_read_lead_bank on public.lead_bank;
create policy sales_rep_read_lead_bank on public.lead_bank for select using (public.is_sales_rep());
drop policy if exists sales_rep_add_lead_bank on public.lead_bank;
create policy sales_rep_add_lead_bank on public.lead_bank for insert
  with check (public.is_sales_rep() and owner_id = auth.uid());
drop policy if exists sales_rep_update_lead_bank on public.lead_bank;
create policy sales_rep_update_lead_bank on public.lead_bank for update
  using (public.is_sales_rep() and (owner_id is null or owner_id = auth.uid()))
  with check (public.is_sales_rep() and (owner_id is null or owner_id = auth.uid()));

-- 5. Sales deals: reps see and edit only their own deals.
drop policy if exists sales_rep_own_deals on public.sales_deals;
create policy sales_rep_own_deals on public.sales_deals for select
  using (public.is_sales_rep() and owner_id = auth.uid());
drop policy if exists sales_rep_add_deals on public.sales_deals;
create policy sales_rep_add_deals on public.sales_deals for insert
  with check (public.is_sales_rep() and owner_id = auth.uid());
drop policy if exists sales_rep_update_deals on public.sales_deals;
create policy sales_rep_update_deals on public.sales_deals for update
  using (public.is_sales_rep() and owner_id = auth.uid())
  with check (public.is_sales_rep() and owner_id = auth.uid());

-- Commission is calculated by the database, never trusted from the browser.
create or replace function public.sales_deals_guard() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare
  n int; v numeric; t_tier int; t_sign numeric; t_res numeric;
begin
  if not public.is_admin() and auth.uid() is not null then
    if tg_op = 'UPDATE' then
      new.owner_id := old.owner_id;
      new.sign_on_bonus := old.sign_on_bonus;
      new.residual_pct := old.residual_pct;
      new.tier_at_close := old.tier_at_close;
      new.commission_paid := old.commission_paid;
      new.sign_on_vest_date := old.sign_on_vest_date;
      if old.stage = 'Closed Won' then
        new.stage := old.stage;
        new.deal_value_mo := old.deal_value_mo;
        new.closed_at := old.closed_at;
      end if;
    else
      new.sign_on_bonus := null; new.residual_pct := null; new.tier_at_close := null;
      new.commission_paid := 'Not yet'; new.sign_on_vest_date := null;
    end if;
  end if;

  if new.stage = 'Closed Won' and (tg_op = 'INSERT' or old.stage is distinct from 'Closed Won') then
    v := coalesce(new.deal_value_mo,
      case new.package when 'Starter' then 1500 when 'Growth' then 2500 when 'Pro' then 4000 end);
    if v is null then
      raise exception 'Set the package or monthly value before closing.';
    end if;
    select count(*) into n from public.sales_deals
      where owner_id = new.owner_id and stage = 'Closed Won' and id <> new.id;
    n := n + 1;
    select x.tier, x.s, x.r into t_tier, t_sign, t_res
      from (values (1,1,3,50,5),(2,4,6,60,7),(3,7,10,75,10),(4,11,15,85,12),(5,16,20,100,15),(6,21,1000000,100,20))
        as x(tier, lo, hi, s, r)
      where n between x.lo and x.hi;
    new.deal_value_mo := v;
    new.tier_at_close := t_tier;
    new.sign_on_bonus := round(v * t_sign / 100);
    new.residual_pct := t_res;
    new.closed_at := coalesce(new.closed_at, now());
    new.sign_on_vest_date := coalesce(new.sign_on_vest_date, (now() + interval '3 months')::date);
    new.commission_paid := coalesce(new.commission_paid, 'Not yet');
  end if;
  return new;
end $$;
drop trigger if exists sales_deals_guard on public.sales_deals;
create trigger sales_deals_guard before insert or update on public.sales_deals
  for each row execute function public.sales_deals_guard();

-- 6. Activity log: reps read all (shared lead history, scoreboard), write only as themselves.
drop policy if exists sales_rep_read_activities on public.sales_activities;
create policy sales_rep_read_activities on public.sales_activities for select using (public.is_sales_rep());
drop policy if exists sales_rep_add_activities on public.sales_activities;
create policy sales_rep_add_activities on public.sales_activities for insert
  with check (public.is_sales_rep() and owner_id = auth.uid());

-- 7. Notifications: reps can only notify admins (call booked, closed won).
drop policy if exists sales_rep_notify_admins on public.notifications;
create policy sales_rep_notify_admins on public.notifications for insert
  with check (public.is_sales_rep() and exists (select 1 from public.profiles p where p.id = user_id and p.role = 'admin'));

commit;
