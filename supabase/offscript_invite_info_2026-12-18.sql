-- Read by the offscript-invite edge function (service role only). osr stays unexposed.
create or replace function public.osr_invite_info(p_role text)
returns jsonb
language sql stable security definer
set search_path = osr, pg_catalog
as $$
  select jsonb_build_object(
    'name', r.name, 'email', r.email,
    'portal_enabled', coalesce((select value from osr.settings where key = 'portal_enabled'), 'false') = 'true')
  from osr.reviewers r
  where r.role = p_role and r.label = 'live' and r.role in ('brooke', 'robin')
  limit 1
$$;
revoke all on function public.osr_invite_info(text) from public, anon, authenticated;
grant execute on function public.osr_invite_info(text) to service_role;
