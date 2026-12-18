-- 0030: corrige "column reference v.id_venta is ambiguous" al autorizar varias ventas a la vez.
-- En autorizar_ventas, el alias de la tabla (v) chocaba con la variable de fila v. Se renombra el alias.
-- Re-ejecutable.
do $$
declare actual text; nuevo text;
begin
  select pg_get_functiondef('public.autorizar_ventas(text[],uuid)'::regprocedure) into actual;
  if position('update public.ventas v set' in actual) = 0 then return; end if; -- ya corregida
  nuevo := replace(actual, 'update public.ventas v set', 'update public.ventas vt set');
  nuevo := replace(nuevo, 'md5(p_id_operacion::text||v.id_venta)', 'md5(p_id_operacion::text||vt.id_venta)');
  nuevo := replace(nuevo, 'from ordenadas o where v.id_venta=o.id_venta', 'from ordenadas o where vt.id_venta=o.id_venta');
  if position('update public.ventas vt set' in nuevo) = 0
     or position('||vt.id_venta)' in nuevo) = 0
     or position('where vt.id_venta=o.id_venta' in nuevo) = 0 then
    raise exception 'No se pudo corregir autorizar_ventas';
  end if;
  execute nuevo;
end $$;
