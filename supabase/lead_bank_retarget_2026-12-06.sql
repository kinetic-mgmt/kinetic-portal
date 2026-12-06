-- Kinetic Portal: re sort the Lead Bank around who we actually want (2026-12-06)
-- First choice: Bank on Brooke style personal brands (lenders, agents, advisors).
-- Then OWL style (sells to business owners) and SRS style (owner run trades).
-- The old score is kept in fit_score_before so nothing is lost.

begin;

alter table public.lead_bank add column if not exists target_type text;
alter table public.lead_bank add column if not exists fit_score_before int;
alter table public.lead_bank add column if not exists fit_note text;

update public.lead_bank set fit_score_before = fit_score where fit_score_before is null;

with c as (
  select id, lower(name) as n, industry as ind from public.lead_bank
), t as (
  select id,
    case
      -- Bank on Brooke style: the person is the brand
      when ind in ('Lending & Finance','Professional Services') and n ~ '(mortgage|lend|loan|wealth|financial planning|planning|asset management|realt|my lender)' then 'brand'
      -- SRS style: owner run trades, big tickets
      when ind in ('Home Services','Local Services') and n ~ '(roof|plumb|heating|air condition|hvac|cooling|electric|remodel|renovation|kitchen|bath|home repair|garage door|gutter|hardscape|silicon pools|j & d customs|fritz baumann|art of the earth)' then 'srs'
      when ind in ('Home Services','Local Services') and n ~ '(window cleaning|pool service|pool maintenance|pool guardians|pest|painting|painters|landscap|pressure wash|moving)' then 'srs_small'
      -- OWL style: sells to business owners
      when ind = 'Staffing' then 'owl'
      when ind in ('Lending & Finance','Professional Services') and n ~ '(insurance|bookkeep|cpa|accounting|tax|law|attorney|title|escrow|it$| it |tech|computer|geekland|sba|funding|business support|socius|brouwer|shecounts)' then 'owl'
      -- Credit repair is a compliance risk, not a fit
      when n ~ 'credit restoration' then 'skip'
      -- Owner led clinics with providers: decent
      when ind = 'Health & Wellness' and n ~ '(medspa|med spa|medical|aesthetic|chiropractic|physical therapy|functional medicine|natural medicine|holistic|acupuncture|wellness clinic|face \+ figure)' then 'other'
      when ind in ('Professional Services') then 'other'   -- architects, engineers
      when ind = 'Coaching & Consulting' then 'other'
      else 'skip'
    end as tt
  from c
)
update public.lead_bank l set
  target_type = case when t.tt = 'srs_small' then 'srs' else t.tt end,
  fit_score = case t.tt
    when 'brand' then 5
    when 'srs' then 4
    when 'owl' then 4
    when 'srs_small' then 3
    when 'other' then case when l.industry = 'Health & Wellness' then 3 else 2 end
    else 1 end,
  fit_note = case t.tt
    when 'brand' then 'First choice: the person is the brand, like Bank on Brooke. Never promise rates or returns.'
    when 'srs' then 'Like SRS: owner run trade with big tickets. Show their real work.'
    when 'owl' then 'Like OWL: sells to business owners. Make them the trusted expert.'
    when 'srs_small' then 'Trade, but smaller tickets. Work after the 4s and 5s.'
    when 'other' then case when l.industry = 'Health & Wellness' then 'Owner led practice. Fine if several providers; skip solo practitioners.' else 'Not a core target. Only with a strong angle.' end
    else 'Not a fit (small ticket, product brand, hospitality or solo service). Leave unless Craig says otherwise.' end
from t where t.id = l.id;

commit;

select target_type, fit_score, count(*) as leads from public.lead_bank group by 1, 2 order by 2 desc, 1;
