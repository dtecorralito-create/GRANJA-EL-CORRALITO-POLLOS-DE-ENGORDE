-- 0027: tipo de producto en la venta: 'Vivo' (por defecto) o 'Procesado'.
-- En pollo vivo el cliente pesa el mismo pollo vivo: no se calcula merma. Las aves pendientes del
-- pesaje preventa se marcan como usadas igual que antes (para que no queden con un peso viejo).
-- Solo en 'Procesado' se compara el peso vivo (preventa) con el peso entregado (merma y rendimiento).
-- Re-ejecutable.

alter table public.ventas add column if not exists tipo_producto text not null default 'Vivo';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'ventas_tipo_producto_check') then
    alter table public.ventas add constraint ventas_tipo_producto_check check (tipo_producto in ('Vivo','Procesado'));
  end if;
end $$;
grant select (tipo_producto), insert (tipo_producto), update (tipo_producto), references (tipo_producto) on public.ventas to authenticated;

-- Las ventas existentes eran de pollo vivo: sin merma (no cambia dinero, libras ni aves).
update public.ventas
   set peso_vivo_real = false, merma_lb = null, merma_pct = null, rendimiento_pct = null
 where tipo_producto = 'Vivo' and (peso_vivo_real or merma_lb is not null);

-- crear_venta recibe p_tipo.
do $$
declare actual text; nuevo text;
begin
  if exists (select 1 from pg_proc where proname = 'crear_venta' and pronargs = 16) then return; end if;
  select pg_get_functiondef(p.oid) into actual from pg_proc p where proname = 'crear_venta' and pronargs = 15;
  nuevo := actual;
  nuevo := replace(nuevo, 'p_importe_total numeric DEFAULT NULL::numeric)', 'p_importe_total numeric DEFAULT NULL::numeric, p_tipo text DEFAULT ''Vivo''::text)');
  nuevo := replace(nuevo, 'if p_id_operacion is null then raise exception ''GRANJA: Falta id_operacion''; end if;',
    'if p_id_operacion is null then raise exception ''GRANJA: Falta id_operacion''; end if;' || chr(10) || 'if coalesce(p_tipo,'''') not in (''Vivo'',''Procesado'') then raise exception ''GRANJA: Tipo de producto inválido''; end if;');
  nuevo := replace(nuevo, 'real:=n>0;', 'real:=n>0 and p_tipo=''Procesado'';');
  nuevo := replace(nuevo, 'merma_pct,rendimiento_pct)', 'merma_pct,rendimiento_pct,tipo_producto)');
  nuevo := replace(nuevo, 'else null end,rend);', 'else null end,rend,p_tipo);');
  if nuevo = actual
     or position('p_tipo text DEFAULT' in nuevo) = 0
     or position('Tipo de producto inválido' in nuevo) = 0
     or position('real:=n>0 and p_tipo' in nuevo) = 0
     or position('rendimiento_pct,tipo_producto)' in nuevo) = 0
     or position('rend,p_tipo);' in nuevo) = 0 then
    raise exception 'No se pudo adaptar crear_venta';
  end if;
  drop function public.crear_venta(text,text,date,integer,numeric,numeric,text,text,uuid,text,text,text,boolean,jsonb,numeric);
  execute nuevo;
end $$;

revoke all on function public.crear_venta(text,text,date,integer,numeric,numeric,text,text,uuid,text,text,text,boolean,jsonb,numeric,text) from public, anon;
grant execute on function public.crear_venta(text,text,date,integer,numeric,numeric,text,text,uuid,text,text,text,boolean,jsonb,numeric,text) to authenticated;

-- Las vistas muestran el tipo (no es dinero: también el operario).
do $$
declare v text; def text;
begin
  foreach v in array array['v_ventas_admin','v_ventas_op'] loop
    def := pg_get_viewdef(('public.' || v)::regclass);
    if position('tipo_producto' in def) = 0 then
      def := regexp_replace(def, '\s+FROM ventas', ', tipo_producto' || chr(10) || '   FROM ventas');
      if position('tipo_producto' in def) = 0 then raise exception 'No se pudo adaptar %', v; end if;
      execute 'create or replace view public.' || v || ' as ' || def;
    end if;
  end loop;
end $$;
