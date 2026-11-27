-- Alta atómica del lote junto con el control de peso del día de ingreso.
alter table public.control_peso add column if not exists id_operacion uuid;
create unique index if not exists control_peso_id_operacion_uidx on public.control_peso(id_operacion) where id_operacion is not null;
create or replace function public.crear_lote(
  p_id_lote text, p_fecha_ingreso date, p_aves_iniciales integer, p_genetica text,
  p_dias_objetivo integer, p_galpon text, p_area_m2 numeric, p_costo_pollito_total numeric,
  p_proveedor text, p_peso_inicial_lb numeric, p_aves_muestra integer,
  p_peso_total_lb numeric, p_peso_prom_lb numeric, p_peso_ref_lb numeric,
  p_desviacion_pct numeric, p_obs text, p_id_control text, p_id_operacion uuid
) returns json language plpgsql security invoker set search_path=public as $$
declare v_costo numeric(12,2);
begin
  if not public.usuario_activo() then raise exception 'GRANJA: Usuario inactivo'; end if;
  if p_id_operacion is null then raise exception 'GRANJA: Falta id_operacion'; end if;
  if exists(select 1 from public.control_peso where id_operacion=p_id_operacion) then
    return json_build_object('ok',true,'repetido',true);
  end if;
  if p_id_lote is null or p_id_control is null or p_fecha_ingreso is null or p_aves_iniciales<=0
     or p_genetica not in ('Cobb 500','Ross 308','Hubbard','Arbor Acres')
     or p_dias_objetivo not between 20 and 90
     or (p_peso_inicial_lb is not null and p_peso_inicial_lb<0)
     or (p_aves_muestra is not null and p_aves_muestra<=0)
     or (p_peso_total_lb is not null and p_peso_total_lb<=0)
     or (p_peso_prom_lb is not null and (p_peso_prom_lb<=0 or p_peso_prom_lb>=30)) then
    raise exception 'GRANJA: Datos del lote o de la muestra inicial inválidos';
  end if;
  v_costo := case when public.es_admin() then coalesce(p_costo_pollito_total,0) else 0 end;
  insert into public.lotes(id_lote,fecha_ingreso,aves_iniciales,genetica,dias_objetivo,galpon,area_m2,costo_pollito_total,proveedor,peso_inicial_lb,obs,created_by)
  values(p_id_lote,p_fecha_ingreso,p_aves_iniciales,p_genetica,p_dias_objetivo,nullif(p_galpon,''),p_area_m2,v_costo,nullif(p_proveedor,''),p_peso_inicial_lb,nullif(p_obs,''),auth.uid());
  if p_peso_prom_lb is not null then
    insert into public.control_peso(id_control,id_lote,fecha,edad_dias,aves_muestra,peso_total_lb,peso_prom_lb,peso_ref_lb,desviacion_pct,obs,created_by,id_operacion)
    values(p_id_control,p_id_lote,p_fecha_ingreso,coalesce((select valor::int from public.parametros where nombre='EDAD_INGRESO_DIAS'),1),p_aves_muestra,p_peso_total_lb,p_peso_prom_lb,p_peso_ref_lb,p_desviacion_pct,nullif(p_obs,''),auth.uid(),p_id_operacion);
  end if;
  return json_build_object('ok',true,'id_lote',p_id_lote);
end $$;
revoke all on function public.crear_lote(text,date,integer,text,integer,text,numeric,numeric,text,numeric,integer,numeric,numeric,numeric,numeric,text,text,uuid) from public,anon;
grant execute on function public.crear_lote(text,date,integer,text,integer,text,numeric,numeric,text,numeric,integer,numeric,numeric,numeric,numeric,text,text,uuid) to authenticated;

-- Compatibilidad con lotes previos: el peso del día de ingreso cuenta como primer control.
insert into public.control_peso(id_control,id_lote,fecha,edad_dias,aves_muestra,peso_total_lb,peso_prom_lb,peso_ref_lb,desviacion_pct,created_by)
select 'PESO-INICIAL-'||l.id_lote,l.id_lote,l.fecha_ingreso,
       coalesce((select valor::int from public.parametros where nombre='EDAD_INGRESO_DIAS'),1),
       1,l.peso_inicial_lb,l.peso_inicial_lb,
       (select tr.peso_lb from public.tabla_referencia tr where tr.genetica in (l.genetica,'ESTANDAR') and tr.edad_dias=coalesce((select valor::int from public.parametros where nombre='EDAD_INGRESO_DIAS'),1) order by (tr.genetica=l.genetica) desc limit 1),
       null,l.created_by
from public.lotes l
where l.peso_inicial_lb>0 and not exists(select 1 from public.control_peso c where c.id_lote=l.id_lote);
