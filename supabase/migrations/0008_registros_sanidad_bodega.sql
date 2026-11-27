-- Ola A2: sanidad, diario con salida opcional de bodega, borrado y registros.
alter table public.gastos_lote add column if not exists num_factura text;
alter table public.registro_diario add column if not exists id_operacion uuid;
create unique index if not exists registro_diario_id_operacion_uidx on public.registro_diario(id_operacion) where id_operacion is not null;
-- La categoría es texto libre: la lista vigente se documenta en docs/CONTRATOS.md.

create table if not exists public.sanidad (
  id text primary key default gen_random_uuid()::text,
  id_lote text not null references public.lotes(id_lote),
  fecha date not null,
  tipo text not null default 'Tratamiento',
  producto text not null,
  dosis text,
  unidad text,
  via text,
  duracion_dias integer check (duracion_dias is null or duracion_dias >= 0),
  hora time,
  dias_retiro integer not null default 0 check (dias_retiro >= 0),
  fecha_fin_retiro date generated always as (fecha + dias_retiro) stored,
  monto_usd numeric(12,2) check (monto_usd is null or monto_usd >= 0),
  num_factura text,
  obs text,
  id_operacion uuid not null unique,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
alter table public.sanidad enable row level security;
revoke all on public.sanidad from public, anon;
grant select, insert, update, delete on public.sanidad to authenticated;
grant select(id,id_lote,fecha,tipo,producto,dosis,unidad,via,duracion_dias,hora,dias_retiro,fecha_fin_retiro,num_factura,obs,id_operacion,created_by,created_at) on public.sanidad to authenticated;
grant insert(id,id_lote,fecha,tipo,producto,dosis,unidad,via,duracion_dias,hora,dias_retiro,monto_usd,num_factura,obs,id_operacion,created_by) on public.sanidad to authenticated;
drop policy if exists sanidad_read on public.sanidad;
create policy sanidad_read on public.sanidad for select to authenticated using(public.usuario_activo());
drop policy if exists sanidad_insert on public.sanidad;
create policy sanidad_insert on public.sanidad for insert to authenticated with check (
  public.usuario_activo() and created_by=auth.uid()
  and (public.es_admin() or monto_usd is null)
  and exists(select 1 from public.lotes l where l.id_lote=sanidad.id_lote and l.estado='Activo')
);
drop policy if exists sanidad_delete on public.sanidad;
create policy sanidad_delete on public.sanidad for delete to authenticated using(public.es_admin());
drop policy if exists sanidad_update on public.sanidad;
create policy sanidad_update on public.sanidad for update to authenticated using(public.es_admin()) with check(public.es_admin());
create or replace view public.v_sanidad_admin as
select * from public.sanidad where public.usuario_activo() and public.es_admin();
revoke all on public.v_sanidad_admin from public,anon;
grant select on public.v_sanidad_admin to authenticated;
create or replace view public.v_retiro_sanitario as
select distinct on (id_lote) id_lote,fecha_fin_retiro,producto,tipo
from public.sanidad
where public.usuario_activo() and dias_retiro>0 and fecha_fin_retiro>=((now() at time zone 'America/Guayaquil')::date)
order by id_lote,fecha_fin_retiro desc;
revoke all on public.v_retiro_sanitario from public,anon;
grant select on public.v_retiro_sanitario to authenticated;

create or replace function public.registrar_diario(
  p_id_registro text,p_id_lote text,p_fecha date,p_consumo_alimento_lb numeric,
  p_tipo_alimento text default null,p_cantidad_bodega_lb numeric default null,
  p_agua numeric default null,p_temp_min_c numeric default null,p_temp_max_c numeric default null,
  p_obs text default null,p_id_operacion uuid default null
) returns json language plpgsql security definer set search_path=public as $$
declare l public.lotes%rowtype; n numeric; saldo numeric; edad integer;
begin
  if not public.usuario_activo() then raise exception 'GRANJA: Usuario inactivo'; end if;
  if p_id_operacion is null then raise exception 'GRANJA: Falta id_operacion'; end if;
  select * into l from public.lotes where id_lote=p_id_lote for update;
  if not found or l.estado<>'Activo' then raise exception 'GRANJA: Lote inexistente o cerrado'; end if;
  if exists(select 1 from public.registro_diario where id_operacion=p_id_operacion)
     or exists(select 1 from public.entregas_alimento where id_operacion=p_id_operacion) then
    return json_build_object('ok',true,'repetido',true);
  end if;
  if p_consumo_alimento_lb is null and nullif(trim(coalesce(p_obs,'')),'') is null then
    raise exception 'GRANJA: Ingrese el consumo de alimento o una observación';
  end if;
  if p_consumo_alimento_lb<0 then raise exception 'GRANJA: Consumo inválido'; end if;
  if p_temp_min_c is not null and (p_temp_min_c<0 or p_temp_min_c>50) then raise exception 'GRANJA: Temperatura mínima fuera de rango'; end if;
  if p_temp_max_c is not null and (p_temp_max_c<0 or p_temp_max_c>50) then raise exception 'GRANJA: Temperatura máxima fuera de rango'; end if;
  if p_temp_min_c is not null and p_temp_max_c is not null and p_temp_max_c<p_temp_min_c then raise exception 'GRANJA: Temperatura máxima menor que mínima'; end if;
  edad:=greatest(0,p_fecha-l.fecha_ingreso+1);
  insert into public.registro_diario(id_registro,id_lote,fecha,edad_dias,consumo_alimento_lb,tipo_alimento,agua,temp_min_c,temp_max_c,obs,created_by,id_operacion)
  values(p_id_registro,p_id_lote,p_fecha,edad,p_consumo_alimento_lb,p_tipo_alimento,p_agua,p_temp_min_c,p_temp_max_c,p_obs,auth.uid(),p_id_operacion);
  if coalesce(p_cantidad_bodega_lb,0)>0 then
    if p_tipo_alimento is null then raise exception 'GRANJA: Seleccione el tipo de alimento'; end if;
    select coalesce(sum(cantidad_lb),0)-coalesce((select sum(e.cantidad_lb) from public.entregas_alimento e where e.tipo_alimento=p_tipo_alimento),0)
      into saldo from public.compras_alimento where tipo_alimento=p_tipo_alimento;
    if p_cantidad_bodega_lb>saldo then raise exception 'GRANJA: Solo hay % lb de % en bodega',saldo,p_tipo_alimento; end if;
    select sum(c.costo_total)/nullif(sum(c.cantidad_lb),0) into n from public.compras_alimento c where c.tipo_alimento=p_tipo_alimento;
    if coalesce(n,0)<=0 then raise exception 'GRANJA: Primero registre una compra de este alimento para conocer su costo'; end if;
    insert into public.entregas_alimento(id_entrega,id_lote,fecha,tipo_alimento,cantidad_lb,costo_lb,obs,id_operacion,created_by)
    values('E-'||gen_random_uuid(),p_id_lote,p_fecha,p_tipo_alimento,p_cantidad_bodega_lb,null,'Entrega desde registro diario '||p_id_registro,p_id_operacion,auth.uid());
  end if;
  return json_build_object('ok',true,'saldo_restante',case when coalesce(p_cantidad_bodega_lb,0)>0 then saldo-p_cantidad_bodega_lb else null end);
end $$;
revoke all on function public.registrar_diario(text,text,date,numeric,text,numeric,numeric,numeric,numeric,text,uuid) from public,anon;
grant execute on function public.registrar_diario(text,text,date,numeric,text,numeric,numeric,numeric,numeric,text,uuid) to authenticated;

-- Prohibir que el periodo de retiro incluya la fecha de autorización.
create or replace function public.autorizar_venta(p_id_venta text,p_id_operacion uuid) returns json
language plpgsql security definer set search_path=public as $$
declare v public.ventas%rowtype; l public.lotes%rowtype; n int; retiro date; hoy date:=(now() at time zone 'America/Guayaquil')::date;
begin
  if not public.es_admin() then raise exception 'GRANJA: Se requiere administrador'; end if;
  if p_id_operacion is null then raise exception 'GRANJA: Falta id_operacion'; end if;
  select id_lote into v.id_lote from public.ventas where id_venta=p_id_venta;
  if not found then raise exception 'GRANJA: Venta inexistente'; end if;
  select * into l from public.lotes where id_lote=v.id_lote for update;
  if not found or l.estado<>'Activo' then raise exception 'GRANJA: El lote está cerrado'; end if;
  select * into v from public.ventas where id_venta=p_id_venta for update;
  if exists(select 1 from public.ventas where autorizacion_id_operacion=p_id_operacion) then return json_build_object('ok',true,'repetido',true); end if;
  if v.estado_venta<>'Progreso' then raise exception 'GRANJA: Solo se autoriza una venta en progreso'; end if;
  select max(fecha_fin_retiro) into retiro from public.sanidad where id_lote=v.id_lote and dias_retiro>0 and fecha_fin_retiro>=hoy;
  if retiro is not null then raise exception 'GRANJA: Retiro sanitario activo hasta %',to_char(retiro,'DD/MM/YYYY'); end if;
  n:=public.aves_vivas(v.id_lote);
  if v.aves_vendidas>n then raise exception 'GRANJA: Solo hay % aves vivas en el lote %',n,v.id_lote; end if;
  update public.ventas set estado_venta='Autorizada',autorizado_por=auth.uid(),autorizado_en=now(),autorizacion_id_operacion=p_id_operacion where id_venta=p_id_venta;
  update public.parametros set valor=v.precio_usd_lb where nombre='PRECIO_LB_DEFAULT';
  if v.peso_vivo_real and v.rendimiento_pct>0 and v.rendimiento_pct<=150 then update public.parametros set valor=v.rendimiento_pct where nombre='RENDIMIENTO_PCT'; end if;
  return json_build_object('ok',true,'vivas_restantes',n-v.aves_vendidas,'ingreso_usd',v.ingreso_usd);
end $$;
revoke all on function public.autorizar_venta(text,uuid) from public,anon;
grant execute on function public.autorizar_venta(text,uuid) to authenticated;

create or replace function public.autorizar_ventas(p_ids text[],p_id_operacion uuid) returns json
language plpgsql security definer set search_path=public as $$
declare lote text; v public.ventas%rowtype; n int; total numeric(12,2):=0; aves int:=0; retiro date; rendimiento numeric; precio numeric;
begin
  if not public.es_admin() then raise exception 'GRANJA: Se requiere administrador'; end if;
  if p_id_operacion is null or cardinality(p_ids)=0 then raise exception 'GRANJA: Faltan ventas o id_operacion'; end if;
  if exists(select 1 from public.ventas where autorizacion_id_operacion=p_id_operacion) then return json_build_object('ok',true,'repetido',true); end if;
  if exists(select 1 from unnest(p_ids) x where not exists(select 1 from public.ventas v0 where v0.id_venta=x)) then raise exception 'GRANJA: Venta inexistente'; end if;
  select count(distinct id_lote),min(id_lote) into n,lote from public.ventas where id_venta=any(p_ids);
  if n<>1 or cardinality(p_ids)<>(select count(distinct x) from unnest(p_ids) x) then raise exception 'GRANJA: Las ventas deben pertenecer al mismo lote sin duplicados'; end if;
  perform 1 from public.lotes where id_lote=lote and estado='Activo' for update;
  if not found then raise exception 'GRANJA: El lote está cerrado'; end if;
  select max(fecha_fin_retiro) into retiro from public.sanidad where id_lote=lote and dias_retiro>0 and fecha_fin_retiro>=(now() at time zone 'America/Guayaquil')::date;
  if retiro is not null then raise exception 'GRANJA: Retiro sanitario activo hasta %',to_char(retiro,'DD/MM/YYYY'); end if;
  for v in select * from public.ventas where id_venta=any(p_ids) order by id_venta for update loop
    if v.estado_venta<>'Progreso' then raise exception 'GRANJA: Solo se autorizan ventas en progreso'; end if;
    aves:=aves+v.aves_vendidas; total:=total+v.ingreso_usd;
    if v.peso_vivo_real and v.rendimiento_pct>0 and v.rendimiento_pct<=150 then rendimiento:=coalesce(rendimiento,0)+v.rendimiento_pct; precio:=v.precio_usd_lb; end if;
  end loop;
  n:=public.aves_vivas(lote);
  if aves>n then raise exception 'GRANJA: Solo hay % aves vivas en el lote %',n,lote; end if;
  with ordenadas as (select id_venta,row_number() over(order by id_venta) posicion from public.ventas where id_venta=any(p_ids))
  update public.ventas v set estado_venta='Autorizada',autorizado_por=auth.uid(),autorizado_en=now(),
    autorizacion_id_operacion=case when o.posicion=1 then p_id_operacion else md5(p_id_operacion::text||v.id_venta)::uuid end
  from ordenadas o where v.id_venta=o.id_venta;
  update public.parametros set valor=(select precio_usd_lb from public.ventas where id_venta=(select id_venta from unnest(p_ids) id_venta order by id_venta limit 1)) where nombre='PRECIO_LB_DEFAULT';
  if rendimiento is not null then update public.parametros set valor=rendimiento/(select count(*) from public.ventas where id_venta=any(p_ids) and peso_vivo_real and rendimiento_pct>0 and rendimiento_pct<=150) where nombre='RENDIMIENTO_PCT'; end if;
  return json_build_object('ok',true,'ingreso_usd',total,'vivas_restantes',n-aves);
end $$;
revoke all on function public.autorizar_ventas(text[],uuid) from public,anon;
grant execute on function public.autorizar_ventas(text[],uuid) to authenticated;

create or replace function public.proteger_borrado_compra_alimento() returns trigger
language plpgsql security definer set search_path=public as $$
declare stock numeric;
begin
  select coalesce(sum(cantidad_lb),0)-coalesce((select sum(e.cantidad_lb) from public.entregas_alimento e where e.tipo_alimento=old.tipo_alimento),0)
    into stock from public.compras_alimento c where c.tipo_alimento=old.tipo_alimento and c.id_compra<>old.id_compra;
  if stock<0 then raise exception 'GRANJA: No se puede borrar la compra porque deja saldo negativo'; end if;
  return old;
end $$;
drop trigger if exists compras_alimento_proteger_borrado on public.compras_alimento;
create trigger compras_alimento_proteger_borrado before delete on public.compras_alimento for each row execute function public.proteger_borrado_compra_alimento();
revoke all on function public.proteger_borrado_compra_alimento() from public,anon;
grant execute on function public.proteger_borrado_compra_alimento() to authenticated;

-- Borrado administrativo. Registro diario y entregas se restringen a lote activo.
drop policy if exists registro_delete on public.registro_diario;
create policy registro_delete on public.registro_diario for delete to authenticated using(public.es_admin() and exists(select 1 from public.lotes l where l.id_lote=registro_diario.id_lote and l.estado='Activo'));
drop policy if exists bajas_delete on public.bajas;
create policy bajas_delete on public.bajas for delete to authenticated using(public.es_admin() and exists(select 1 from public.lotes l where l.id_lote=bajas.id_lote and l.estado='Activo'));
drop policy if exists peso_delete on public.control_peso;
create policy peso_delete on public.control_peso for delete to authenticated using(public.es_admin() and exists(select 1 from public.lotes l where l.id_lote=control_peso.id_lote and l.estado='Activo'));
drop policy if exists pesaje_delete on public.pesaje_individual;
create policy pesaje_delete on public.pesaje_individual for delete to authenticated using(public.es_admin() and lote_faena is null and exists(select 1 from public.lotes l where l.id_lote=pesaje_individual.id_lote and l.estado='Activo'));
drop policy if exists alimento_delete on public.entregas_alimento;
create policy alimento_delete on public.entregas_alimento for delete to authenticated using(public.es_admin() and exists(select 1 from public.lotes l where l.id_lote=entregas_alimento.id_lote and l.estado='Activo'));
drop policy if exists compras_alimento_admin on public.compras_alimento;
create policy compras_alimento_admin on public.compras_alimento for all to authenticated using(public.es_admin() and public.usuario_activo()) with check(public.es_admin() and public.usuario_activo() and created_by=auth.uid());
drop policy if exists gastos_admin on public.gastos_lote;
create policy gastos_admin on public.gastos_lote for all to authenticated using(public.es_admin() and exists(select 1 from public.lotes l where l.id_lote=gastos_lote.id_lote and l.estado='Activo')) with check(public.es_admin() and exists(select 1 from public.lotes l where l.id_lote=gastos_lote.id_lote and l.estado='Activo'));
drop policy if exists pagos_admin on public.pagos_venta;
create policy pagos_admin on public.pagos_venta for all to authenticated using(public.es_admin()) with check(public.es_admin());
drop policy if exists ventas_delete on public.ventas;
create policy ventas_delete on public.ventas for delete to authenticated using(public.es_admin() and estado_venta<>'Autorizada');
drop policy if exists ventas_update on public.ventas;
create policy ventas_update on public.ventas for update to authenticated using(public.usuario_activo() and ((public.es_admin() and estado_venta<>'Autorizada') or (created_by=auth.uid() and estado_venta='Progreso'))) with check(public.usuario_activo());

create or replace view public.v_registros_lote as
select tipo,id,fecha,autor,resumen,id_lote from (
 select 'Diario'::text tipo,d.id_registro id,d.fecha,d.created_by::text autor,concat('Consumo: ',coalesce(d.consumo_alimento_lb::text,'—'),' lb',case when d.obs is not null then ' · '||d.obs else '' end) resumen,d.id_lote from public.registro_diario d
 union all select 'Baja',b.id_baja,b.fecha,b.created_by::text,concat(b.motivo,' · Ave ',b.num_ave),b.id_lote from public.bajas b
 union all select 'Peso',c.id_control,c.fecha,c.created_by::text,concat(c.aves_muestra,' aves · ',c.peso_total_lb,' lb'),c.id_lote from public.control_peso c
 union all select 'Preventa',p.id_registro,p.fecha_pesaje,p.created_by::text,concat('Ave ',p.num_ave,' · ',p.peso_vivo_lb,' lb'),p.id_lote from public.pesaje_individual p
 union all select 'Venta',v.id_venta,v.fecha,v.created_by::text,concat(v.aves_vendidas,' aves · ',v.estado_venta),v.id_lote from public.ventas v
 union all select 'Gasto',g.id_gasto,g.fecha,g.created_by::text,concat(g.categoria,' · ',coalesce(g.descripcion,'')),g.id_lote from public.gastos_lote g
 union all select 'Sanidad',s.id,s.fecha,s.created_by::text,concat(s.tipo,' · ',s.producto),s.id_lote from public.sanidad s
 union all select 'Entrega',e.id_entrega,e.fecha,e.created_by::text,concat(e.tipo_alimento,' · ',e.cantidad_lb,' lb'),e.id_lote from public.entregas_alimento e
 union all select 'Compra',c.id_compra,c.fecha,c.created_by::text,concat(c.tipo_alimento,' · ',c.cantidad_lb,' lb'),null::text from public.compras_alimento c
 union all select 'Cobro',p.id_pago,p.fecha,p.created_by::text,concat('Pago de venta ',p.id_venta),v.id_lote from public.pagos_venta p join public.ventas v on v.id_venta=p.id_venta
) r where public.usuario_activo() and (r.id_lote is null or exists(select 1 from public.lotes l where l.id_lote=r.id_lote));
revoke all on public.v_registros_lote from public,anon;
grant select on public.v_registros_lote to authenticated;
create or replace view public.v_registros_lote_admin as
select r.*,case when tipo='Gasto' then (select monto from public.gastos_lote g where g.id_gasto=r.id) when tipo='Sanidad' then (select monto_usd from public.sanidad s where s.id=r.id) when tipo='Venta' then (select ingreso_usd from public.ventas v where v.id_venta=r.id) else null end monto_usd
from public.v_registros_lote r where public.es_admin();
revoke all on public.v_registros_lote_admin from public,anon;
grant select on public.v_registros_lote_admin to authenticated;
