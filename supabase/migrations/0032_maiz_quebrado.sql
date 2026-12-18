-- 0032: nuevo tipo de alimento "Maíz quebrado" (para dar color al pollo) en compras, entregas, ajustes y bodega.
-- Re-ejecutable.
do $$
declare t text; def text;
  lista constant text := $l$('Preinicial','Inicial','Crecimiento','Engorde','Finalizador','Maíz quebrado')$l$;
begin
  foreach t in array array['entregas_alimento','compras_alimento','ajustes_alimento'] loop
    execute format('alter table public.%I drop constraint if exists %I', t, t || '_tipo_alimento_check');
    execute format('alter table public.%I add constraint %I check (tipo_alimento in %s)', t, t || '_tipo_alimento_check', lista);
  end loop;

  def := pg_get_viewdef('public.v_bodega_alimento'::regclass);
  if position('Maíz quebrado' in def) = 0 then
    def := replace(def, $r$'Finalizador'::text]$r$, $r$'Finalizador'::text, 'Maíz quebrado'::text]$r$);
    if position('Maíz quebrado' in def) = 0 then raise exception 'No se pudo adaptar v_bodega_alimento'; end if;
    execute 'create or replace view public.v_bodega_alimento as ' || def;
  end if;
end $$;
