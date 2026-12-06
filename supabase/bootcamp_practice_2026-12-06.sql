-- Boot Camp practice mode (2026-12-06)
-- Uncertified reps work the real portal screens against their own private sandbox:
-- practice_leads, practice_deals, practice_activities, practice_clients.
-- Nothing here ever touches lead_bank, sales_deals, sales_activities or clients,
-- never notifies Craig, and is wiped when the rep certifies.
-- Six "portal steps" (kind 'practice') are checked by complete_practice().

begin;

-- 1. Sandbox tables (same shape and rules as the real ones, no foreign keys to real data) -------
create table if not exists public.practice_leads (like public.lead_bank including defaults including constraints);
alter table public.practice_leads add column if not exists sandbox uuid not null default auth.uid() references auth.users(id) on delete cascade;
alter table public.practice_leads add column if not exists added_by_rep boolean not null default true;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'practice_leads_pkey') then
    alter table public.practice_leads add primary key (id);
  end if;
end $$;
create index if not exists practice_leads_sandbox on public.practice_leads (sandbox);

create table if not exists public.practice_deals (like public.sales_deals including defaults including constraints);
alter table public.practice_deals add column if not exists sandbox uuid not null default auth.uid() references auth.users(id) on delete cascade;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'practice_deals_pkey') then
    alter table public.practice_deals add primary key (id);
  end if;
end $$;
alter table public.practice_deals alter column owner_id set default auth.uid();
create index if not exists practice_deals_sandbox on public.practice_deals (sandbox);

create table if not exists public.practice_activities (like public.sales_activities including defaults including constraints);
alter table public.practice_activities add column if not exists sandbox uuid not null default auth.uid() references auth.users(id) on delete cascade;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'practice_activities_pkey') then
    alter table public.practice_activities add primary key (id);
  end if;
end $$;
alter table public.practice_activities alter column owner_id set default auth.uid();
create index if not exists practice_activities_sandbox on public.practice_activities (sandbox, created_at desc);

create table if not exists public.practice_clients (
  id uuid primary key default gen_random_uuid(),
  sandbox uuid not null references auth.users(id) on delete cascade,
  name text not null, company text, email text, phone text, instagram text, services text,
  status text not null default 'Active', package text, monthly numeric, client_since timestamptz not null default now()
);
create index if not exists practice_clients_sandbox on public.practice_clients (sandbox);

create table if not exists public.practice_visits (
  sandbox uuid not null default auth.uid() references auth.users(id) on delete cascade,
  page text not null,
  at timestamptz not null default now(),
  primary key (sandbox, page)
);

-- 2. Row level security: a rep sees and changes only their own sandbox. Admin can read all. -------
do $$
declare t text;
begin
  foreach t in array array['practice_leads', 'practice_deals', 'practice_activities', 'practice_clients', 'practice_visits'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists own_sandbox on public.%I', t);
    execute format('create policy own_sandbox on public.%I for all using (sandbox = auth.uid() or public.is_admin()) with check (sandbox = auth.uid())', t);
  end loop;
end $$;
-- Practice clients are set up by the seed, not by the rep.
drop policy if exists own_sandbox on public.practice_clients;
create policy own_sandbox on public.practice_clients for select using (sandbox = auth.uid() or public.is_admin());
-- A practice lead is up for grabs (no owner) or the rep's own.
drop policy if exists own_sandbox on public.practice_leads;
create policy own_sandbox on public.practice_leads for all
  using (sandbox = auth.uid() or public.is_admin())
  with check (sandbox = auth.uid() and (owner_id is null or owner_id = auth.uid()));
-- Activities are logged only as yourself.
drop policy if exists own_sandbox on public.practice_activities;
create policy own_sandbox on public.practice_activities for all
  using (sandbox = auth.uid() or public.is_admin())
  with check (sandbox = auth.uid() and owner_id = auth.uid());

-- 3. Practice deal rules: same as real, but a practice deal stops at "With Craig". -------
create or replace function public.practice_deals_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.sign_on_bonus := null; new.residual_pct := null; new.tier_at_close := null;
  new.commission_paid := 'Not yet'; new.sign_on_vest_date := null; new.client_id := null;
  if tg_op = 'UPDATE' then
    new.owner_id := old.owner_id; new.sandbox := old.sandbox;
    if old.stage = 'With Craig' then new.stage := old.stage; end if;
  elsif new.stage = 'With Craig' then
    raise exception 'Start the deal in Discovery, then hand it to Craig.';
  end if;
  if new.stage in ('Proposal', 'Closed Won') then
    raise exception 'Hand this deal to Craig. He runs the proposal and the close.';
  end if;
  if new.stage = 'With Craig' and (tg_op = 'INSERT' or old.stage is distinct from 'With Craig') then
    if new.handoff is null then raise exception 'Fill in the handoff checklist before sending this deal to Craig.'; end if;
    new.handoff_at := coalesce(new.handoff_at, now());
  end if;
  return new;
end $$;
drop trigger if exists practice_deals_guard on public.practice_deals;
create trigger practice_deals_guard before insert or update on public.practice_deals
  for each row execute function public.practice_deals_guard();

-- 4. The practice client book, same columns as my_sales_clients(). -------
create or replace function public.practice_my_sales_clients(p_owner uuid default null)
returns table (
  id uuid, name text, company text, email text, phone text, instagram text, services text, status text,
  owner_id uuid, package text, monthly numeric, residual_pct numeric, client_since timestamptz,
  last_check_in timestamptz, last_health text, check_ins int, cadence_days int, next_check_in date
)
language sql stable security definer set search_path = public as $$
  with s as (
    select c.*,
      (select max(a.created_at) from public.practice_activities a where a.client_id = c.id and a.kind <> 'note') as last_ci,
      (select a.outcome from public.practice_activities a where a.client_id = c.id and a.outcome in ('happy', 'neutral', 'at_risk')
         order by a.created_at desc limit 1) as health,
      (select count(*)::int from public.practice_activities a where a.client_id = c.id and a.kind <> 'note') as n_ci,
      case when c.client_since > now() - interval '90 days' then 14 else 30 end as cad
    from public.practice_clients c
    where c.sandbox = coalesce(p_owner, auth.uid()) and (c.sandbox = auth.uid() or public.is_admin())
  )
  select s.id, s.name, s.company, s.email, s.phone, s.instagram, s.services, s.status, s.sandbox, s.package, s.monthly,
    5::numeric, s.client_since, s.last_ci, s.health, s.n_ci, s.cad,
    (coalesce(s.last_ci, s.client_since) + make_interval(days => s.cad))::date
  from s order by 18 nulls first, 2;
$$;
revoke all on function public.practice_my_sales_clients(uuid) from public, anon;
grant execute on function public.practice_my_sales_clients(uuid) to authenticated;

-- 5. Seed and reset a rep's sandbox. Every business is made up. -------
create or replace function public.practice_seed(p_reset boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null or not (public.is_sales_rep() or public.is_admin()) then raise exception 'Not allowed'; end if;
  if p_reset then
    delete from public.practice_activities where sandbox = me;
    delete from public.practice_deals where sandbox = me;
    delete from public.practice_leads where sandbox = me;
    delete from public.practice_clients where sandbox = me;
  end if;
  if not exists (select 1 from public.practice_leads where sandbox = me) then
    insert into public.practice_leads (sandbox, added_by_rep, name, status, industry, contact_name, email, phone, website, social, location,
      fit_score, target_type, angle, fit_note)
    select me, false, x.* from (values
      ('Lindsey Rowe Homes', 'New', 'Professional Services', 'Lindsey Rowe', 'lindsey@lindseyrowehomes.example', '(614) 555 0101', 'lindseyrowehomes.example', '@lindseyrowehomes', 'Columbus, OH', 5, 'brand', 'Top agent at her brokerage, 60 closings last year, last Instagram post 9 weeks ago.', 'PRACTICE LEAD. The person is the brand.'),
      ('Marcus Bell Mortgage', 'New', 'Lending & Finance', 'Marcus Bell', 'marcus@bellmortgage.example', '(513) 555 0102', 'bellmortgage.example', '@marcusbelllends', 'Cincinnati, OH', 5, 'brand', 'Posts only rate graphics from corporate. Great Google reviews mention how patient he is.', 'PRACTICE LEAD. Bank on Brooke style.'),
      ('Erin Cho Financial', 'New', 'Lending & Finance', 'Erin Cho', 'erin@chofinancial.example', '(937) 555 0103', 'chofinancial.example', '@erinchoplans', 'Dayton, OH', 4, 'brand', 'Financial advisor, runs a monthly workshop, no video anywhere.', 'PRACTICE LEAD.'),
      ('Summit Benefits Group', 'New', 'Professional Services', 'Dana Whitfield', 'dana@summitbenefits.example', '(614) 555 0104', 'summitbenefits.example', 'linkedin.com/company/summit-benefits-example', 'Columbus, OH', 5, 'owl', 'Benefits agency for employers with 20 to 200 staff. LinkedIn quiet for 4 months.', 'PRACTICE LEAD. OWL style.'),
      ('Keystone Staffing', 'New', 'Staffing', 'Ray Alvarez', 'ray@keystonestaffing.example', '(216) 555 0105', 'keystonestaffing.example', 'linkedin.com/company/keystone-staffing-example', 'Cleveland, OH', 4, 'owl', 'Just opened a second office. Job posts but no brand content.', 'PRACTICE LEAD.'),
      ('Harbor CPA Partners', 'New', 'Professional Services', 'Nina Patel', 'nina@harborcpa.example', '(419) 555 0106', 'harborcpa.example', '', 'Toledo, OH', 4, 'owl', 'Three partner firm, website blog last updated 2024.', 'PRACTICE LEAD.'),
      ('Torres Roofing', 'New', 'Home Services', 'Mike Torres', 'mike@torresroofing.example', '(614) 555 0107', 'torresroofing.example', '@torresroofingoh', 'Columbus, OH', 5, 'srs', '3 crews, 4.8 stars from 210 reviews, Facebook once a month.', 'PRACTICE LEAD. SRS style.'),
      ('Brightline HVAC', 'New', 'Home Services', 'Jen Okafor', 'jen@brightlinehvac.example', '(513) 555 0108', 'brightlinehvac.example', '@brightlinehvac', 'Cincinnati, OH', 4, 'srs', 'Owner answers reviews herself. Great before and after photos sitting on Google only.', 'PRACTICE LEAD.'),
      ('Oak and Iron Remodeling', 'New', 'Home Services', 'Sam Reed', 'sam@oakandiron.example', '(330) 555 0109', 'oakandiron.example', '@oakandironremodel', 'Akron, OH', 4, 'srs', 'Beautiful kitchen projects, last Instagram post in the spring.', 'PRACTICE LEAD.'),
      ('Fresh Fold Laundry', 'New', 'Local Services', 'Tony Greco', 'tony@freshfold.example', '(614) 555 0110', 'freshfold.example', '@freshfoldlaundry', 'Columbus, OH', 2, 'other', 'Single location laundromat. Low ticket.', 'PRACTICE LEAD. Weak fit: practice saying no.'),
      ('Glow Juice Bar', 'New', 'Hospitality', 'Ava Brooks', 'hello@glowjuice.example', '(614) 555 0111', 'glowjuice.example', '@glowjuicebar', 'Columbus, OH', 1, 'skip', 'Franchise, corporate runs marketing.', 'PRACTICE LEAD. Not a fit: franchise.'),
      ('Peak Physical Therapy', 'New', 'Health & Wellness', 'Dr. Leah Grant', 'leah@peakpt.example', '(937) 555 0112', 'peakpt.example', '@peakptdayton', 'Dayton, OH', 3, 'other', 'Owner led clinic, posts staff birthdays only.', 'PRACTICE LEAD.')
    ) as x(name, status, industry, contact_name, email, phone, website, social, location, fit_score, target_type, angle, fit_note);
  end if;
  if not exists (select 1 from public.practice_clients where sandbox = me) then
    insert into public.practice_clients (sandbox, name, company, email, phone, instagram, services, package, monthly, client_since) values
      (me, 'Jordan Hayes', 'Hayes Home Loans', 'jordan@hayeshomeloans.example', '(614) 555 0120', '@jordanhayeslends', 'Instagram, Facebook, LinkedIn', 'Growth', 2500, now() - interval '20 days'),
      (me, 'Priya Shah', 'Shah Insurance Group', 'priya@shahinsurance.example', '(513) 555 0121', '', 'LinkedIn, Facebook', 'Starter', 1500, now() - interval '120 days');
    insert into public.practice_activities (sandbox, owner_id, client_id, kind, outcome, notes, created_at)
      select me, me, c.id, 'call', 'happy', 'Monthly check in. Loves the LinkedIn carousel posts.', now() - interval '33 days'
      from public.practice_clients c where c.sandbox = me and c.company = 'Shah Insurance Group';
  end if;
  return jsonb_build_object('leads', (select count(*) from public.practice_leads where sandbox = me));
end $$;
revoke all on function public.practice_seed(boolean) from public, anon;
grant execute on function public.practice_seed(boolean) to authenticated;

-- 6. The six portal steps. -------
alter table public.training_schedule drop constraint if exists training_schedule_kind_check;
alter table public.training_schedule add constraint training_schedule_kind_check
  check (kind = any (array['video', 'lesson', 'drill', 'assignment', 'exam', 'roleplay', 'practice']));

create or replace function public.practice_check(p_uid uuid, p_item text) returns text
language plpgsql stable security definer set search_path = public as $$
declare n int; miss text[] := '{}';
begin
  if p_item = 'p1' then
    select array_agg(x) into miss from unnest(array['my-day', 'lead-bank', 'sales', 'my-clients', 'commissions', 'scripts']) x
      where not exists (select 1 from public.practice_visits v where v.sandbox = p_uid and v.page = x);
    if miss is not null then
      return 'Open every page at least once. Still to visit: ' || array_to_string(array(select case m
        when 'my-day' then 'My Day' when 'lead-bank' then 'Lead Bank' when 'sales' then 'Pipeline'
        when 'my-clients' then 'My Clients' when 'commissions' then 'Commissions' else 'Scripts' end from unnest(miss) m), ', ') || '.';
    end if;
  elsif p_item = 'p2' then
    select count(*) into n from public.practice_leads where sandbox = p_uid and owner_id = p_uid and not added_by_rep;
    if n < 3 then miss := miss || format('claim 3 practice leads from Up for grabs (you have %s)', n); end if;
    if not exists (select 1 from public.practice_leads where sandbox = p_uid and added_by_rep and owner_id = p_uid
        and coalesce(trim(name), '') <> '' and (coalesce(trim(email), '') <> '' or coalesce(trim(phone), '') <> '')
        and (coalesce(trim(website), '') <> '' or coalesce(trim(social), '') <> '') and coalesce(trim(angle), '') <> '') then
      miss := miss || 'add 1 new lead of your own with a name, an email or phone, a website or social link, and your angle'::text;
    end if;
  elsif p_item = 'p3' then
    if not exists (
      select 1 from public.practice_leads l
      where l.sandbox = p_uid and l.owner_id = p_uid and l.next_follow_up is not null
        and (select count(*) from public.practice_activities a where a.lead_bank_id = l.id and a.kind <> 'note') >= 3
        and (select count(distinct a.kind) from public.practice_activities a where a.lead_bank_id = l.id and a.kind <> 'note') >= 2) then
      miss := miss || 'on one practice lead, log at least 3 touches using at least 2 kinds (for example a call, an email and a DM), and leave a next follow up date set'::text;
    end if;
  elsif p_item = 'p4' then
    if not exists (select 1 from public.practice_deals where sandbox = p_uid and stage in ('Discovery', 'With Craig')
        and coalesce(trim(next_step), '') <> '' and next_step_date is not null) then
      miss := miss || 'turn a practice lead into a deal in Discovery with a next step and a next step date'::text;
    end if;
  elsif p_item = 'p5' then
    if not exists (select 1 from public.practice_deals where sandbox = p_uid and stage = 'With Craig' and handoff is not null and closing_call_at is not null) then
      miss := miss || 'hand a practice deal off to Craig with the full handoff form and a closing call time'::text;
    end if;
  elsif p_item = 'p6' then
    if not exists (select 1 from public.practice_activities where sandbox = p_uid and client_id is not null and outcome in ('happy', 'neutral', 'at_risk')) then
      miss := miss || 'log a check in on one of your practice clients in My Clients, with how they sound'::text;
    end if;
    if not exists (select 1 from public.practice_visits where sandbox = p_uid and page = 'commissions') then
      miss := miss || 'open Commissions and price out 3 Growth clients in the calculator'::text;
    end if;
  else
    return 'Unknown step.';
  end if;
  if coalesce(array_length(miss, 1), 0) > 0 then
    return 'Not yet. Still to do: ' || array_to_string(miss, '; ') || '.';
  end if;
  return null;
end $$;

create or replace function public.complete_practice(p_item text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.training_schedule; why text;
begin
  s := public.bootcamp_check_open(auth.uid(), p_item, array['practice']);
  why := public.practice_check(auth.uid(), p_item);
  if why is not null then return jsonb_build_object('passed', false, 'why', why); end if;
  insert into public.training_progress (user_id, lesson_id, quiz_score, completed_at)
    values (auth.uid(), p_item, 100, now()) on conflict (user_id, lesson_id) do nothing;
  return jsonb_build_object('passed', true);
end $$;
revoke all on function public.complete_practice(text) from public, anon;
grant execute on function public.complete_practice(text) to authenticated;

-- 7. Wipe the sandbox the moment a rep certifies. -------
create or replace function public.practice_wipe_on_certify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.practice_leads where sandbox = new.user_id) and public.sales_rep_certified(new.user_id) then
    delete from public.practice_activities where sandbox = new.user_id;
    delete from public.practice_deals where sandbox = new.user_id;
    delete from public.practice_leads where sandbox = new.user_id;
    delete from public.practice_clients where sandbox = new.user_id;
    delete from public.practice_visits where sandbox = new.user_id;
  end if;
  return new;
end $$;
drop trigger if exists practice_wipe_on_certify on public.training_progress;
create trigger practice_wipe_on_certify after insert or update on public.training_progress
  for each row execute function public.practice_wipe_on_certify();

commit;
