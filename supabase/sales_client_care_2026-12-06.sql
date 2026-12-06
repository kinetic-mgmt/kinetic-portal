-- Kinetic Portal: reps see and look after their own clients (2026-12-06)
-- A client belongs to the rep who closed it (clients.sales_owner_id).
-- Reps never read the clients table directly; they get a safe, limited view
-- through my_sales_clients(), and log check ins in sales_activities.

begin;

alter table public.clients add column if not exists sales_owner_id uuid references public.profiles(id);
create index if not exists clients_sales_owner_idx on public.clients(sales_owner_id);
alter table public.sales_deals add column if not exists client_id uuid references public.clients(id);
alter table public.sales_activities add column if not exists client_id uuid references public.clients(id);
create index if not exists sales_activities_client_idx on public.sales_activities(client_id, created_at desc);

-- Does the signed in rep own this client?
create or replace function public.owns_client(cid uuid) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.clients where id = cid and sales_owner_id = auth.uid());
$$;

-- Deal guard, now also protecting client_id (only admins link a deal to a client).
create or replace function public.sales_deals_guard() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare
  n int; v numeric; t_tier int; t_sign numeric; t_res numeric;
begin
  if not public.is_admin() and auth.uid() is not null then
    if tg_op = 'UPDATE' then
      new.owner_id := old.owner_id;
      new.client_id := old.client_id;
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
      new.client_id := null;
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

-- When an admin links a won deal to a client, that client belongs to the deal's rep.
create or replace function public.sales_deals_link_client() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  if new.client_id is not null and new.owner_id is not null
     and (tg_op = 'INSERT' or new.client_id is distinct from old.client_id or new.owner_id is distinct from old.owner_id) then
    update public.clients set sales_owner_id = new.owner_id where id = new.client_id;
  end if;
  return new;
end $$;
drop trigger if exists sales_deals_link_client on public.sales_deals;
create trigger sales_deals_link_client after insert or update on public.sales_deals
  for each row execute function public.sales_deals_link_client();

-- A check in on a client stamps clients.last_contact_at (also feeds the app's Follow Ups).
create or replace function public.sales_activity_touch_client() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  if new.client_id is not null and new.kind <> 'note' then
    update public.clients set last_contact_at = new.created_at where id = new.client_id;
  end if;
  return new;
end $$;
drop trigger if exists sales_activity_touch_client on public.sales_activities;
create trigger sales_activity_touch_client after insert on public.sales_activities
  for each row execute function public.sales_activity_touch_client();

-- Reps: read activity on leads and deals, and on their own clients only. Write only as themselves.
drop policy if exists sales_rep_read_activities on public.sales_activities;
create policy sales_rep_read_activities on public.sales_activities for select
  using (public.is_sales_rep() and (client_id is null or public.owns_client(client_id)));
drop policy if exists sales_rep_add_activities on public.sales_activities;
create policy sales_rep_add_activities on public.sales_activities for insert
  with check (public.is_sales_rep() and owner_id = auth.uid() and (client_id is null or public.owns_client(client_id)));

-- The rep's client book (admins: everyone's, or one rep's with p_owner).
-- Limited, safe columns only. Check in due = 14 days in the first 90 days, then 30
-- (or the client's follow_days if set).
drop function if exists public.my_sales_clients(uuid);
create function public.my_sales_clients(p_owner uuid default null)
returns table (
  id uuid, name text, company text, email text, phone text, instagram text, services text, status text,
  owner_id uuid, package text, monthly numeric, residual_pct numeric, client_since timestamptz,
  last_check_in timestamptz, last_health text, check_ins int, cadence_days int, next_check_in date
)
language sql stable security definer set search_path to 'public' as $$
  with base as (
    select c.*, d.package as d_package, d.deal_value_mo, d.residual_pct as d_res, d.closed_at
    from public.clients c
    left join lateral (
      select * from public.sales_deals d where d.client_id = c.id order by d.closed_at desc nulls last limit 1
    ) d on true
    where coalesce(c.is_demo, false) = false
      and c.sales_owner_id is not null
      and (c.sales_owner_id = auth.uid() or (public.is_admin() and (p_owner is null or c.sales_owner_id = p_owner)))
  ), stats as (
    select b.*,
      (select max(a.created_at) from public.sales_activities a where a.client_id = b.id and a.kind <> 'note') as last_ci,
      (select a.outcome from public.sales_activities a where a.client_id = b.id and a.outcome in ('happy','neutral','at_risk')
         order by a.created_at desc limit 1) as health,
      (select count(*)::int from public.sales_activities a where a.client_id = b.id and a.kind <> 'note') as n_ci,
      coalesce(b.closed_at, b.created_at) as since
    from base b
  )
  select s.id, s.name::text, s.company::text, s.email::text, s.phone::text, s.instagram::text, s.services::text, s.status::text,
    s.sales_owner_id, s.d_package::text,
    coalesce(s.deal_value_mo, nullif(regexp_replace(coalesce(s.retainer::text, ''), '[^0-9.]', '', 'g'), '')::numeric),
    s.d_res, s.since, s.last_ci, s.health, s.n_ci,
    coalesce(nullif(s.follow_days, 0), case when s.since > now() - interval '90 days' then 14 else 30 end)::int,
    (coalesce(s.last_ci, s.since) + make_interval(days =>
      coalesce(nullif(s.follow_days, 0), case when s.since > now() - interval '90 days' then 14 else 30 end)::int))::date
  from stats s
  order by 18 nulls first, 2;
$$;

commit;
