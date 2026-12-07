do $$
declare r record; def text;
begin
  for r in select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace
           where n.nspname='public' and p.prosrc ilike '%boot camp%' loop
    def := pg_get_functiondef(r.oid);
    def := replace(def, 'Boot Camp is done.', 'Ignition is done.');
    def := replace(def, 'finished Boot Camp', 'finished Ignition');
    def := replace(def, 'Boot Camp assignment', 'Ignition assignment');
    def := replace(def, 'Boot Camp', 'Ignition');
    execute def;
  end loop;
end $$;
select count(*) left_over from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prosrc ilike '%boot camp%';
