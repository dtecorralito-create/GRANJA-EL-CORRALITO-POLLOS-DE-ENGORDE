-- 0031: v_ventas_admin incluye saldo_usd (total - pagos). Inicio, Reportes y el Resumen del lote lo piden;
-- sin esta columna la consulta fallaba y el Inicio mostraba $0 en ingresos y "no hay ventas".
-- Re-ejecutable.
do $$
declare def text;
begin
  def := pg_get_viewdef('public.v_ventas_admin'::regclass);
  if position('saldo_usd' in def) = 0 then
    def := regexp_replace(def, '\s+FROM ventas',
      ', (GREATEST((0)::numeric, (ventas.ingreso_usd - COALESCE(( SELECT sum(p.monto) FROM pagos_venta p WHERE (p.id_venta = ventas.id_venta)), (0)::numeric))))::numeric(12,2) AS saldo_usd'
      || chr(10) || '   FROM ventas');
    if position('saldo_usd' in def) = 0 then raise exception 'No se pudo adaptar v_ventas_admin'; end if;
    execute 'create or replace view public.v_ventas_admin as ' || def;
  end if;
end $$;
