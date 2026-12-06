-- Kinetic Portal: reps hand qualified deals to Craig, Craig closes (2026-12-06)
-- New stage 'With Craig'. A rep can only move a deal there by filling the
-- handoff checklist. After that only an admin moves the stage
-- (Proposal, Closed Won, Closed Lost). The rep stays owner, so the
-- commission is still theirs.

begin;

alter table public.sales_deals add column if not exists handoff jsonb;
alter table public.sales_deals add column if not exists handoff_at timestamptz;
alter table public.sales_deals add column if not exists closing_call_at timestamptz;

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
      -- Once a deal is with Craig (or later), only Craig moves it.
      if old.stage in ('With Craig', 'Proposal', 'Closed Won') then
        new.stage := old.stage;
        if old.stage = 'Closed Won' then
          new.deal_value_mo := old.deal_value_mo;
          new.closed_at := old.closed_at;
        end if;
      elsif new.stage in ('Proposal', 'Closed Won') then
        raise exception 'Hand this deal to Craig. He runs the proposal and the close.';
      end if;
    else
      if new.stage in ('With Craig', 'Proposal', 'Closed Won') then
        raise exception 'Start the deal in Discovery, then hand it to Craig.';
      end if;
      new.client_id := null;
      new.sign_on_bonus := null; new.residual_pct := null; new.tier_at_close := null;
      new.commission_paid := 'Not yet'; new.sign_on_vest_date := null;
    end if;
  end if;

  if new.stage = 'With Craig' and (tg_op = 'INSERT' or old.stage is distinct from 'With Craig') then
    if new.handoff is null then
      raise exception 'Fill in the handoff checklist before sending this deal to Craig.';
    end if;
    new.handoff_at := coalesce(new.handoff_at, now());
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

commit;

-- The stage list is enforced by a check constraint; add 'With Craig'.
alter table public.sales_deals drop constraint if exists sales_deals_stage_check;
alter table public.sales_deals add constraint sales_deals_stage_check
  check (stage = any (array['Lead','Contacted','Discovery','With Craig','Proposal','Closed Won','Closed Lost']));
