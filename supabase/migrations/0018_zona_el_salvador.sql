-- 0018 · Zona horaria de la granja: El Salvador (UTC−6), no Ecuador. Re-ejecutable.
do $$
declare
  f text;
  d text;
  v text;
begin
  foreach f in array array['public.autorizar_venta(text,uuid)', 'public.autorizar_ventas(text[],uuid)'] loop
    d := pg_get_functiondef(f::regprocedure);
    if position('America/Guayaquil' in d) > 0 then
      execute replace(d, 'America/Guayaquil', 'America/El_Salvador');
    end if;
  end loop;
  v := pg_get_viewdef('public.v_retiro_sanitario'::regclass, true);
  if position('America/Guayaquil' in v) > 0 then
    execute 'create or replace view public.v_retiro_sanitario as ' || replace(v, 'America/Guayaquil', 'America/El_Salvador');
  end if;
end $$;

-- Zona por defecto de la base para current_date / now()::date en las funciones.
alter database postgres set timezone to 'America/El_Salvador';
