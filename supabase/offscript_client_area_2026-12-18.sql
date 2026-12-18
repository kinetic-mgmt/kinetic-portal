-- Off Script client area in the portal.
-- Lets Brooke and Robin use the existing osr review system while signed in to the portal,
-- identified by auth.uid() instead of a link token. The token RPCs (osr_load, osr_decide, ...)
-- are untouched, so the token page keeps working and both write the same osr.events history.
--
-- Access model:
--   * osr.reviewers.user_id links a portal account to the 'brooke' or 'robin' reviewer row.
--     Off Script access comes ONLY from that link, never from profiles.client_id, so Robin's
--     account (client_id null) can never reach Bank on Brooke rows, and Brooke's Bank on Brooke
--     client_id gives nothing in osr.
--   * Portal admins act as the live admin reviewer and can preview what each host sees.
--   * osr.settings.portal_enabled is the flag. While it is 'false', hosts get "not open yet";
--     admins can still preview.

alter table osr.reviewers
  add column if not exists user_id uuid unique references auth.users(id) on delete set null;

insert into osr.settings(key, value) values ('portal_enabled', 'false') on conflict (key) do nothing;
insert into osr.settings(key, value) values ('ep1_status', 'in_edit') on conflict (key) do nothing;
insert into osr.settings(key, value) values ('trailer_status', 'published') on conflict (key) do nothing;
-- Show content Kinetic maintains for the hosts (JSON). Folder links and dates live here, not in the public repo.
insert into osr.settings(key, value) values ('files', '[]') on conflict (key) do nothing;
insert into osr.settings(key, value) values ('schedule', '[]') on conflict (key) do nothing;

-- Who is calling, from the portal session.
create or replace function osr.me()
returns osr.reviewers
language plpgsql stable security definer
set search_path = osr, pg_catalog
as $$
declare r osr.reviewers;
begin
  if auth.uid() is null then return null; end if;
  select * into r from osr.reviewers
   where user_id = auth.uid() and active and role in ('brooke', 'robin')
   limit 1;
  if r.id is not null then return r; end if;
  if public.is_admin() then
    select * into r from osr.reviewers where role = 'admin' and label = 'live' and active order by id limit 1;
    return r;
  end if;
  return null;
end $$;

create or replace function osr.setting(p_key text)
returns text language sql stable
set search_path = osr, pg_catalog
as $$ select value from osr.settings where key = p_key $$;

-- Everything the client area shows. p_as lets an admin preview a host's exact view.
create or replace function public.osr_load_me(p_as text default null)
returns jsonb
language plpgsql security definer
set search_path = osr, pg_catalog
as $$
declare me osr.reviewers; view_role text; view_name text;
begin
  me := osr.me();
  if me.id is null then raise exception 'There is no show linked to this account yet.'; end if;
  if me.role <> 'admin' and coalesce(osr.setting('portal_enabled'), 'false') <> 'true' then
    raise exception 'Your show page is not open yet. Kinetic will let you know when it is ready.';
  end if;
  view_role := me.role; view_name := me.name;
  if me.role = 'admin' and p_as in ('brooke', 'robin') then
    view_role := p_as;
    select name into view_name from osr.reviewers where role = p_as and label = 'live' order by id limit 1;
  end if;
  return jsonb_build_object(
    'me', jsonb_build_object('role', view_role, 'name', view_name,
                             'is_admin', me.role = 'admin', 'previewing', view_role <> me.role),
    'portal_enabled', coalesce(osr.setting('portal_enabled'), 'false') = 'true',
    'revision_limit', osr.limit_n(),
    'extra_round_fee', osr.fee_n(),
    'show', jsonb_build_object(
      'ep1_status', coalesce(osr.setting('ep1_status'), 'in_edit'),
      'trailer_status', coalesce(osr.setting('trailer_status'), 'published'),
      'files', coalesce(osr.setting('files'), '[]')::jsonb,
      'schedule', coalesce(osr.setting('schedule'), '[]')::jsonb),
    'items', (select coalesce(jsonb_agg(osr.item_json(i.id, false) order by i.id desc), '[]')
              from osr.items i
              where not osr.is_archived(i.id))
  );
end $$;

-- A host's decision from the portal. Same rules and same events table as osr_decide.
create or replace function public.osr_decide_me(p_item integer, p_version integer, p_action text, p_note text default '')
returns jsonb
language plpgsql security definer
set search_path = osr, pg_catalog
as $$
declare me osr.reviewers; v osr.versions; n text := btrim(coalesce(p_note, ''));
begin
  me := osr.me();
  if me.id is null then raise exception 'There is no show linked to this account yet.'; end if;
  if me.role not in ('brooke', 'robin') then raise exception 'Only Brooke and Robin can approve.'; end if;
  if coalesce(osr.setting('portal_enabled'), 'false') <> 'true' then
    raise exception 'Your show page is not open yet.'; end if;
  if p_action not in ('approve', 'revise', 'reject') then raise exception 'Unknown decision.'; end if;
  if p_action in ('revise', 'reject') and n = '' then
    raise exception 'Please add a note so Kinetic knows what to change.'; end if;
  if length(n) > 4000 then raise exception 'That note is too long.'; end if;
  perform 1 from osr.items where id = p_item for update;
  if not found or osr.is_archived(p_item) then raise exception 'That item is not open for review.'; end if;
  v := osr.current_version(p_item);
  if v.id is distinct from p_version then
    raise exception 'A newer version is up. Refresh to see it.'; end if;
  if osr.decision(v.id, 'brooke') = 'approve' and osr.decision(v.id, 'robin') = 'approve' then
    raise exception 'This version is already approved by both of you.'; end if;
  insert into osr.events(item_id, version_id, actor_role, actor_name, action, note)
  values (p_item, v.id, me.role, me.name, p_action, n);
  return osr.item_json(p_item, false);
end $$;

-- Admin only: set the episode and trailer status shown to the hosts.
create or replace function public.osr_set_show_me(p_key text, p_value text)
returns void
language plpgsql security definer
set search_path = osr, pg_catalog
as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  if p_key not in ('ep1_status', 'trailer_status') then raise exception 'Unknown setting.'; end if;
  if p_value not in ('recorded', 'in_edit', 'in_review', 'approved', 'published') then
    raise exception 'Unknown status.'; end if;
  update osr.settings set value = p_value where key = p_key;
end $$;

revoke all on function osr.me() from public, anon, authenticated;
revoke all on function public.osr_load_me(text) from public, anon;
revoke all on function public.osr_decide_me(integer, integer, text, text) from public, anon;
revoke all on function public.osr_set_show_me(text, text) from public, anon;
grant execute on function public.osr_load_me(text) to authenticated;
grant execute on function public.osr_decide_me(integer, integer, text, text) to authenticated;
grant execute on function public.osr_set_show_me(text, text) to authenticated;
