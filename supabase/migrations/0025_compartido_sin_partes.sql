-- 0025: un gasto compartido sin partes en ningún lote no debe quedar "huérfano".
-- Si se borran todas sus partes (gastos_lote), se borra también el encabezado.
-- Re-ejecutable.

create or replace function public.compartido_borrar_si_vacio() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.id_gasto_compartido is not null
     and not exists (select 1 from public.gastos_lote where id_gasto_compartido = old.id_gasto_compartido) then
    delete from public.gastos_compartidos where id_gasto_compartido = old.id_gasto_compartido;
  end if;
  return null;
end $$;

revoke all on function public.compartido_borrar_si_vacio() from public, anon, authenticated;

drop trigger if exists gastos_lote_compartido_vacio on public.gastos_lote;
create trigger gastos_lote_compartido_vacio
  after delete on public.gastos_lote
  for each row execute function public.compartido_borrar_si_vacio();

-- Limpieza de los encabezados que ya quedaron sin partes (p. ej. "Mano de obra – transporte de cama", $50,
-- cuyas partes se borraron el 30-nov y se volvió a registrar como "Transporte – cama para los pollos").
delete from public.gastos_compartidos gc
 where not exists (select 1 from public.gastos_lote g where g.id_gasto_compartido = gc.id_gasto_compartido)
   and not exists (select 1 from public.ajustes_alimento a where a.id_gasto_compartido = gc.id_gasto_compartido);
