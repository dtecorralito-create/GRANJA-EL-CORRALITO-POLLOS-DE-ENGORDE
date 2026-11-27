create table if not exists public.ingresos_lote (
  id_ingreso text primary key,
  id_lote text not null references public.lotes(id_lote) on delete cascade,
  fecha date not null,
  tipo text not null check (tipo in ('Menudencia','Gallinaza','Otros')),
  descripcion text,
  cliente text,
  cantidad numeric(14,3),
  unidad text,
  precio_unit numeric(14,4),
  total numeric(14,2) not null check (total > 0),
  forma_pago text not null default 'Efectivo',
  pagado boolean not null default true,
  num_factura text,
  obs text,
  id_operacion uuid not null unique,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.ingresos_lote enable row level security;
revoke all on public.ingresos_lote from public, anon, authenticated;
grant select on public.ingresos_lote to authenticated;
drop policy if exists ingresos_lote_admin_read on public.ingresos_lote;
create policy ingresos_lote_admin_read on public.ingresos_lote for select to authenticated using (public.usuario_activo() and public.es_admin());

create or replace function public.registrar_ingreso_extra(
  p_id_ingreso text,p_id_lote text,p_fecha date,p_tipo text,p_descripcion text,p_cliente text,
  p_cantidad numeric,p_unidad text,p_precio_unit numeric,p_total numeric,p_forma_pago text,
  p_pagado boolean,p_num_factura text,p_obs text,p_id_operacion uuid
) returns json language plpgsql security definer set search_path=public as $$
declare total_redondeado numeric(14,2); precio numeric(14,4);
begin
  if not public.es_admin() or not public.usuario_activo() then raise exception 'GRANJA: Se requiere administrador activo'; end if;
  if p_id_operacion is null then raise exception 'GRANJA: Falta id_operacion'; end if;
  if exists(select 1 from public.ingresos_lote where id_operacion=p_id_operacion) then return json_build_object('ok',true,'repetido',true); end if;
  perform 1 from public.lotes where id_lote=p_id_lote and estado='Activo' for update;
  if not found then raise exception 'GRANJA: Lote inexistente o cerrado'; end if;
  if p_tipo not in ('Menudencia','Gallinaza','Otros') then raise exception 'GRANJA: Tipo de ingreso inválido'; end if;
  total_redondeado:=round(p_total,2);
  if total_redondeado<=0 or p_cantidad<0 or p_precio_unit<0 then raise exception 'GRANJA: Total de ingreso inválido'; end if;
  precio:=case when p_cantidad>0 then round(total_redondeado/p_cantidad,4) else p_precio_unit end;
  insert into public.ingresos_lote(id_ingreso,id_lote,fecha,tipo,descripcion,cliente,cantidad,unidad,precio_unit,total,forma_pago,pagado,num_factura,obs,id_operacion,created_by)
  values(p_id_ingreso,p_id_lote,p_fecha,p_tipo,nullif(btrim(p_descripcion),''),nullif(btrim(p_cliente),''),nullif(p_cantidad,0),nullif(btrim(p_unidad),''),nullif(precio,0),total_redondeado,p_forma_pago,p_pagado,nullif(btrim(p_num_factura),''),nullif(btrim(p_obs),''),p_id_operacion,auth.uid());
  return json_build_object('ok',true,'total',total_redondeado);
end $$;
revoke all on function public.registrar_ingreso_extra(text,text,date,text,text,text,numeric,text,numeric,numeric,text,boolean,text,text,uuid) from public,anon;
grant execute on function public.registrar_ingreso_extra(text,text,date,text,text,text,numeric,text,numeric,numeric,text,boolean,text,text,uuid) to authenticated;

create or replace function public.borrar_ingreso_extra(p_id_ingreso text) returns json
language plpgsql security definer set search_path=public as $$
begin
  if not public.es_admin() or not public.usuario_activo() then raise exception 'GRANJA: Se requiere administrador activo'; end if;
  delete from public.ingresos_lote i using public.lotes l where i.id_ingreso=p_id_ingreso and l.id_lote=i.id_lote and l.estado='Activo';
  if not found then raise exception 'GRANJA: Ingreso inexistente o lote cerrado'; end if;
  return json_build_object('ok',true);
end $$;
revoke all on function public.borrar_ingreso_extra(text) from public,anon;
grant execute on function public.borrar_ingreso_extra(text) to authenticated;

create or replace view public.v_ingresos_extra_por_lote as
select i.id_lote,round(sum(i.total),2) as total_ingresos_extra,
  round(sum(i.total) filter (where not i.pagado),2) as por_cobrar
from public.ingresos_lote i where public.usuario_activo() and public.es_admin() group by i.id_lote;
revoke all on public.v_ingresos_extra_por_lote from public,anon;
grant select on public.v_ingresos_extra_por_lote to authenticated;
