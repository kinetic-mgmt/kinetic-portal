-- Off Script review: signed in admin access for the Kinetic Portal.
-- Mirrors the token admin functions (osr_load, osr_add_item, osr_add_version, osr_set_archived,
-- osr_set_limit, osr_set_fee) for a signed in Kinetic admin, so Craig needs no private link.
-- The token functions are left exactly as they are. Every write lands in the same osr.events history.

create or replace function osr.admin_me()
returns osr.reviewers
language plpgsql stable security definer
set search_path to 'osr', 'pg_catalog'
as $$
declare r osr.reviewers;
begin
  if auth.uid() is null or not public.is_admin() then return null; end if;
  select * into r from osr.reviewers where role = 'admin' and label = 'live' and active order by id limit 1;
  return r;
end $$;

create or replace function public.osr_admin_load()
returns jsonb
language plpgsql security definer
set search_path to 'osr', 'pg_catalog'
as $$
declare me osr.reviewers;
begin
  me := osr.admin_me();
  if me.id is null then raise exception 'Kinetic admin sign in required.'; end if;
  return jsonb_build_object(
    'me', jsonb_build_object('role', me.role, 'name', me.name),
    'portal_enabled', coalesce(osr.setting('portal_enabled'), 'false') = 'true',
    'revision_limit', osr.limit_n(),
    'extra_round_fee', osr.fee_n(),
    'items', (select coalesce(jsonb_agg(osr.item_json(i.id, true) order by i.id desc), '[]') from osr.items i),
    'log', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'item_id', e.item_id,
               'item_title', i.title, 'version_no', x.version_no, 'actor_role', e.actor_role,
               'actor_name', e.actor_name, 'action', e.action, 'note', e.note,
               'created_at', e.created_at) order by e.id desc), '[]')
            from osr.events e left join osr.items i on i.id = e.item_id
            left join osr.versions x on x.id = e.version_id)
  );
end $$;

create or replace function public.osr_admin_add_item(p_title text, p_kind text, p_preview_url text,
  p_description text default '', p_note text default '')
returns jsonb
language plpgsql security definer
set search_path to 'osr', 'pg_catalog'
as $$
declare me osr.reviewers; iid int; vid int;
begin
  me := osr.admin_me();
  if me.id is null then raise exception 'Kinetic admin sign in required.'; end if;
  if btrim(coalesce(p_title,'')) = '' or btrim(coalesce(p_preview_url,'')) = '' then
    raise exception 'A title and a preview link are both needed.'; end if;
  if p_preview_url !~* '^https://' then raise exception 'The preview link must start with https://'; end if;
  insert into osr.items(title, kind, description) values (btrim(p_title), p_kind, coalesce(p_description,''))
    returning id into iid;
  insert into osr.versions(item_id, version_no, preview_url, note)
    values (iid, 1, btrim(p_preview_url), coalesce(p_note,'')) returning id into vid;
  insert into osr.events(item_id, version_id, actor_role, actor_name, action, note)
    values (iid, vid, me.role, me.name, 'upload', coalesce(p_note,''));
  return osr.item_json(iid, true);
end $$;

create or replace function public.osr_admin_add_version(p_item integer, p_preview_url text, p_note text default '')
returns jsonb
language plpgsql security definer
set search_path to 'osr', 'pg_catalog'
as $$
declare me osr.reviewers; vid int; nextno int;
begin
  me := osr.admin_me();
  if me.id is null then raise exception 'Kinetic admin sign in required.'; end if;
  if p_preview_url !~* '^https://' then raise exception 'The preview link must start with https://'; end if;
  perform 1 from osr.items where id = p_item for update;
  if not found then raise exception 'No such item.'; end if;
  select coalesce(max(version_no), 0) + 1 into nextno from osr.versions where item_id = p_item;
  insert into osr.versions(item_id, version_no, preview_url, note)
    values (p_item, nextno, btrim(p_preview_url), coalesce(p_note,'')) returning id into vid;
  insert into osr.events(item_id, version_id, actor_role, actor_name, action, note)
    values (p_item, vid, me.role, me.name, 'upload', coalesce(p_note,''));
  return osr.item_json(p_item, true);
end $$;

create or replace function public.osr_admin_set_archived(p_item integer, p_archived boolean)
returns jsonb
language plpgsql security definer
set search_path to 'osr', 'pg_catalog'
as $$
declare me osr.reviewers;
begin
  me := osr.admin_me();
  if me.id is null then raise exception 'Kinetic admin sign in required.'; end if;
  insert into osr.events(item_id, actor_role, actor_name, action)
    values (p_item, me.role, me.name, case when p_archived then 'archive' else 'unarchive' end);
  return osr.item_json(p_item, true);
end $$;

create or replace function public.osr_admin_set_limit(p_limit integer)
returns jsonb
language plpgsql security definer
set search_path to 'osr', 'pg_catalog'
as $$
declare me osr.reviewers; old int;
begin
  me := osr.admin_me();
  if me.id is null then raise exception 'Kinetic admin sign in required.'; end if;
  if p_limit < 0 or p_limit > 20 then raise exception 'Pick a number from 0 to 20.'; end if;
  old := osr.limit_n();
  update osr.settings set value = p_limit::text where key = 'revision_limit';
  insert into osr.events(actor_role, actor_name, action, note)
    values (me.role, me.name, 'setting', format('Included revision rounds changed from %s to %s', old, p_limit));
  return jsonb_build_object('revision_limit', p_limit);
end $$;

create or replace function public.osr_admin_set_fee(p_fee integer)
returns jsonb
language plpgsql security definer
set search_path to 'osr', 'pg_catalog'
as $$
declare me osr.reviewers; old int;
begin
  me := osr.admin_me();
  if me.id is null then raise exception 'Kinetic admin sign in required.'; end if;
  if p_fee < 0 or p_fee > 10000 then raise exception 'Pick an amount from 0 to 10000.'; end if;
  old := osr.fee_n();
  update osr.settings set value = p_fee::text where key = 'extra_round_fee';
  insert into osr.events(actor_role, actor_name, action, note)
    values (me.role, me.name, 'setting', format('Fee per extra revision round changed from $%s to $%s', old, p_fee));
  return jsonb_build_object('extra_round_fee', p_fee);
end $$;

revoke all on function osr.admin_me() from public, anon;
revoke all on function public.osr_admin_load() from public, anon;
revoke all on function public.osr_admin_add_item(text, text, text, text, text) from public, anon;
revoke all on function public.osr_admin_add_version(integer, text, text) from public, anon;
revoke all on function public.osr_admin_set_archived(integer, boolean) from public, anon;
revoke all on function public.osr_admin_set_limit(integer) from public, anon;
revoke all on function public.osr_admin_set_fee(integer) from public, anon;
grant execute on function public.osr_admin_load() to authenticated;
grant execute on function public.osr_admin_add_item(text, text, text, text, text) to authenticated;
grant execute on function public.osr_admin_add_version(integer, text, text) to authenticated;
grant execute on function public.osr_admin_set_archived(integer, boolean) to authenticated;
grant execute on function public.osr_admin_set_limit(integer) to authenticated;
grant execute on function public.osr_admin_set_fee(integer) to authenticated;
