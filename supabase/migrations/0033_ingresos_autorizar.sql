-- 0033: los ingresos extra del lote se autorizan (como las ventas) y se agrega el tipo "Envío".
-- Solo los autorizados cuentan en el Inicio, Kárdex, reportes y cierre. Los ya registrados quedan "Progreso".
-- Re-ejecutable.
alter table public.ingresos_lote add column if not exists estado text not null default 'Progreso';
alter table public.ingresos_lote add column if not exists autorizado_por uuid references auth.users(id);
alter table public.ingresos_lote add column if not exists autorizado_en timestamptz;
alter table public.ingresos_lote drop constraint if exists ingresos_lote_estado_check;
alter table public.ingresos_lote add constraint ingresos_lote_estado_check check (estado in ('Progreso','Autorizado'));
alter table public.ingresos_lote drop constraint if exists ingresos_lote_tipo_check;
alter table public.ingresos_lote add constraint ingresos_lote_tipo_check check (tipo in ('Menudencia','Gallinaza','Envío','Otros'));

-- Registrar acepta "Envío".
do $$
declare d text;
begin
  d := pg_get_functiondef('public.registrar_ingreso_extra(text,text,date,text,text,text,numeric,text,numeric,numeric,text,boolean,text,text,uuid)'::regprocedure);
  if position('''Envío''' in d) = 0 then
    d := replace(d, $r$p_tipo not in ('Menudencia','Gallinaza','Otros')$r$, $r$p_tipo not in ('Menudencia','Gallinaza','Envío','Otros')$r$);
    if position('''Envío''' in d) = 0 then raise exception 'No se pudo adaptar registrar_ingreso_extra'; end if;
    execute d;
  end if;
end $$;

-- Autorizar uno o varios ingresos (solo superadministrador).
create or replace function public.autorizar_ingresos_extra(p_ids text[]) returns json
language plpgsql security definer set search_path=public as $$
declare n int;
begin
  if not public.es_superadmin() then raise exception 'GRANJA: Solo el superadministrador puede autorizar ingresos'; end if;
  if p_ids is null or cardinality(p_ids)=0 then raise exception 'GRANJA: Elige al menos un ingreso'; end if;
  update public.ingresos_lote i set estado='Autorizado', autorizado_por=auth.uid(), autorizado_en=now()
  from public.lotes l
  where i.id_ingreso=any(p_ids) and i.estado='Progreso' and l.id_lote=i.id_lote and l.estado='Activo';
  get diagnostics n = row_count;
  return json_build_object('ok',true,'autorizados',n);
end $$;
revoke all on function public.autorizar_ingresos_extra(text[]) from public, anon;
grant execute on function public.autorizar_ingresos_extra(text[]) to authenticated;

-- El resumen por lote solo suma autorizados.
create or replace view public.v_ingresos_extra_por_lote as
select i.id_lote,round(sum(i.total),2) as total_ingresos_extra,
  round(sum(i.total) filter (where not i.pagado),2) as por_cobrar
from public.ingresos_lote i where public.usuario_activo() and public.es_admin() and i.estado='Autorizado' group by i.id_lote;

-- Cierre: sumaba una columna inexistente (monto); ahora suma el total de los ingresos autorizados.
do $$
declare d text; f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace
           where n.nspname='public' and p.prosrc like '%sum(monto),0) from public.ingresos_lote where id_lote=$1%' loop
    d := pg_get_functiondef(f);
    d := replace(d, 'sum(monto),0) from public.ingresos_lote where id_lote=$1', 'sum(total),0) from public.ingresos_lote where id_lote=$1 and estado=''''Autorizado''''');
    execute d;
  end loop;
end $$;
