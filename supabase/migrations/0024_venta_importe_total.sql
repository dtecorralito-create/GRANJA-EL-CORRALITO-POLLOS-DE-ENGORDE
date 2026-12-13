-- 0024 · Venta por importe total o por pollo: crear_venta acepta p_importe_total (opcional).
-- Si viene, el ingreso es ese total exacto y el precio por lb es el promedio (total ÷ libras, lo envía la app).
-- Si no viene, sigue igual: ingreso = libras × precio por lb. Re-ejecutable.
do $$
declare
  d text;
  nuevo text;
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname = 'crear_venta' and pg_get_function_identity_arguments(p.oid) like '%p_importe_total%') then
    return; -- ya aplicada
  end if;
  d := pg_get_functiondef('public.crear_venta(text,text,date,integer,numeric,numeric,text,text,uuid,text,text,text,boolean,jsonb)'::regprocedure);
  nuevo := replace(d, 'p_pesos jsonb DEFAULT NULL::jsonb)', 'p_pesos jsonb DEFAULT NULL::jsonb, p_importe_total numeric DEFAULT NULL::numeric)');
  nuevo := replace(nuevo, 'ingreso:=round(p_peso*p_precio,2);',
    'if p_importe_total is not null and p_importe_total < 0 then raise exception ''GRANJA: El importe no puede ser negativo''; end if; ingreso:=round(coalesce(p_importe_total, p_peso*p_precio),2);');
  if position('p_importe_total numeric' in nuevo) = 0 or position('coalesce(p_importe_total' in nuevo) = 0 then
    raise exception 'No se pudo adaptar crear_venta';
  end if;
  drop function public.crear_venta(text,text,date,integer,numeric,numeric,text,text,uuid,text,text,text,boolean,jsonb);
  execute nuevo;
end $$;

revoke all on function public.crear_venta(text,text,date,integer,numeric,numeric,text,text,uuid,text,text,text,boolean,jsonb,numeric) from public, anon;
grant execute on function public.crear_venta(text,text,date,integer,numeric,numeric,text,text,uuid,text,text,text,boolean,jsonb,numeric) to authenticated;
