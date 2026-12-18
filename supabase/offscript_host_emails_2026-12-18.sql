-- Link each host's portal login to her reviewer row by email, so the account can be created
-- at invite time and needs no manual linking. The invite link proves she owns the address.
alter table osr.reviewers add column if not exists email text;

-- The two host addresses are set directly in the database, never in this public repo:
--   update osr.reviewers set email = '<host email>' where role = '<brooke|robin>' and label = 'live';

create or replace function osr.me()
returns osr.reviewers
language plpgsql stable security definer
set search_path = osr, pg_catalog
as $$
declare r osr.reviewers; my_email text;
begin
  if auth.uid() is null then return null; end if;
  select * into r from osr.reviewers
   where user_id = auth.uid() and active and role in ('brooke', 'robin')
   limit 1;
  if r.id is not null then return r; end if;
  select lower(email) into my_email from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if my_email is not null then
    select * into r from osr.reviewers
     where user_id is null and lower(email) = my_email and active and role in ('brooke', 'robin') and label = 'live'
     limit 1;
    if r.id is not null then return r; end if;
  end if;
  if public.is_admin() then
    select * into r from osr.reviewers where role = 'admin' and label = 'live' and active order by id limit 1;
    return r;
  end if;
  return null;
end $$;

revoke all on function osr.me() from public, anon, authenticated;
