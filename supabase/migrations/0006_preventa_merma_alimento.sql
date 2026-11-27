insert into public.parametros(nombre,valor) values ('OUTLIER_DESV_PCT',30),('MERMA_VERDE',4),('MERMA_ROJO',6) on conflict(nombre) do nothing;

create table if not exists public.pesaje_individual (
  id_registro text primary key default gen_random_uuid()::text,
  id_lote text not null references public.lotes(id_lote), fecha_pesaje date not null default current_date,
  num_ave integer not null check(num_ave>0), peso_vivo_lb numeric not null check(peso_vivo_lb>0 and peso_vivo_lb<30),
  peso_vivo_g numeric generated always as (peso_vivo_lb*453.59237) stored,
  es_outlier boolean not null default false, lote_faena text references public.ventas(id_venta),
  id_operacion uuid not null unique, created_by uuid not null default auth.uid(), created_at timestamptz not null default now()
);
alter table public.pesaje_individual enable row level security;
revoke all on public.pesaje_individual from public,anon;
grant select,insert,delete on public.pesaje_individual to authenticated;
drop policy if exists pesaje_read on public.pesaje_individual;
create policy pesaje_read on public.pesaje_individual for select to authenticated using(public.usuario_activo());
drop policy if exists pesaje_insert on public.pesaje_individual;
create policy pesaje_insert on public.pesaje_individual for insert to authenticated with check(public.usuario_activo() and created_by=auth.uid() and exists(select 1 from public.lotes l where l.id_lote=pesaje_individual.id_lote and l.estado='Activo'));
drop policy if exists pesaje_delete on public.pesaje_individual;
create policy pesaje_delete on public.pesaje_individual for delete to authenticated using(public.usuario_activo() and (public.es_admin() or (created_by=auth.uid() and (created_at at time zone 'America/Guayaquil')::date=(now() at time zone 'America/Guayaquil')::date)));
create index if not exists pesaje_individual_lote_pend_idx on public.pesaje_individual(id_lote,fecha_pesaje) where lote_faena is null;

alter table public.ventas add column if not exists peso_vivo_ref_lb numeric;
alter table public.ventas add column if not exists peso_vivo_real boolean not null default false;
alter table public.ventas add column if not exists merma_lb numeric;
alter table public.ventas add column if not exists merma_pct numeric;
alter table public.ventas add column if not exists rendimiento_pct numeric;
drop function if exists public.crear_venta(text,text,date,int,numeric,numeric,text,text,uuid,text,text,text,boolean,jsonb);
create or replace function public.crear_venta(p_id_venta text,p_id_lote text,p_fecha date,p_aves int,p_peso numeric,p_precio numeric,p_forma text,p_cliente text default 'Consumidor final',p_id_operacion uuid default null,p_telefono text default null,p_lugar_entrega text default null,p_obs text default null,p_entregado boolean default false,p_pesos jsonb default null) returns json language plpgsql security definer set search_path=public as $$
declare l public.lotes%rowtype; ingreso numeric(12,2); n int; prom numeric; vivo numeric; merma numeric; rend numeric; real boolean; begin
if not public.usuario_activo() then raise exception 'GRANJA: Usuario inactivo'; end if;
if p_id_operacion is null then raise exception 'GRANJA: Falta id_operacion'; end if;
if p_aves is null or p_aves<=0 then raise exception 'GRANJA: Las aves deben ser mayores que cero'; end if;
if p_peso is null or p_peso<=0 then raise exception 'GRANJA: El peso debe ser mayor que cero'; end if;
if p_precio is null or p_precio<0 then raise exception 'GRANJA: El precio no puede ser negativo'; end if;
if p_forma is null or p_forma not in ('Efectivo','Transferencia','Crédito') then raise exception 'GRANJA: Forma de pago inválida'; end if;
select * into l from public.lotes where id_lote=p_id_lote for update;
if not found or l.estado<>'Activo' then raise exception 'GRANJA: Lote inexistente o cerrado'; end if;
if exists(select 1 from public.ventas where id_operacion=p_id_operacion) then return json_build_object('ok',true,'repetido',true); end if;
n:=public.aves_vivas(p_id_lote); if p_aves>n then raise exception 'GRANJA: Solo hay % aves vivas en el lote %',n,p_id_lote; end if;
select avg(peso_vivo_lb),count(*) into prom,n from public.pesaje_individual where id_lote=p_id_lote and lote_faena is null and not es_outlier;
real:=n>0; vivo:=case when real then prom*p_aves else null end; merma:=case when real then vivo-p_peso else null end; rend:=case when real and vivo>0 then p_peso/vivo*100 else null end; ingreso:=round(p_peso*p_precio,2);
insert into public.ventas(id_venta,id_operacion,id_lote,fecha,aves_vendidas,peso_pesado_lb,pesos_json,precio_usd_lb,ingreso_usd,forma_pago,cliente,telefono,lugar_entrega,obs,entregado,created_by,peso_vivo_ref_lb,peso_vivo_real,merma_lb,merma_pct,rendimiento_pct)
values(p_id_venta,p_id_operacion,p_id_lote,p_fecha,p_aves,p_peso,p_pesos,p_precio,ingreso,p_forma,coalesce(nullif(p_cliente,''),'Consumidor final'),p_telefono,p_lugar_entrega,p_obs,p_entregado,auth.uid(),vivo,real,merma,case when real and vivo>0 then merma/vivo*100 else null end,rend);
if p_forma in ('Efectivo','Transferencia') and ingreso>0 then insert into public.pagos_venta(id_pago,id_venta,fecha,monto,forma_pago,id_operacion,created_by) values('P-'||gen_random_uuid(),p_id_venta,p_fecha,ingreso,p_forma,gen_random_uuid(),auth.uid()); end if;
update public.pesaje_individual set lote_faena=p_id_venta where id_lote=p_id_lote and lote_faena is null and not es_outlier and id_registro in (select id_registro from public.pesaje_individual where id_lote=p_id_lote and lote_faena is null and not es_outlier order by fecha_pesaje,created_at limit p_aves);
return json_build_object('ok',true,'ingreso_usd',ingreso,'peso_vivo_real',real,'merma_lb',merma,'merma_pct',case when real and vivo>0 then merma/vivo*100 else null end,'rendimiento_pct',rend);
end $$;
create or replace function public.autorizar_venta(p_id_venta text,p_id_operacion uuid) returns json language plpgsql security definer set search_path=public as $$ declare v public.ventas%rowtype; l public.lotes%rowtype; n int; begin
if not public.es_admin() then raise exception 'GRANJA: Se requiere administrador'; end if; if p_id_operacion is null then raise exception 'GRANJA: Falta id_operacion'; end if;
select * into v from public.ventas where id_venta=p_id_venta; if not found then raise exception 'GRANJA: Venta inexistente'; end if;
select * into l from public.lotes where id_lote=v.id_lote for update; if not found or l.estado<>'Activo' then raise exception 'GRANJA: El lote está cerrado'; end if; select * into v from public.ventas where id_venta=p_id_venta for update; if not found or v.id_lote<>l.id_lote then raise exception 'GRANJA: Venta inexistente o lote modificado'; end if;
if exists(select 1 from public.ventas where autorizacion_id_operacion=p_id_operacion) or v.autorizacion_id_operacion=p_id_operacion then return json_build_object('ok',true,'repetido',true); end if;
if v.estado_venta<>'Progreso' then raise exception 'GRANJA: Solo se autoriza una venta en progreso'; end if; n:=public.aves_vivas(v.id_lote); if v.aves_vendidas>n then raise exception 'GRANJA: Solo hay % aves vivas en el lote %',n,v.id_lote; end if;
update public.ventas set estado_venta='Autorizada',autorizado_por=auth.uid(),autorizado_en=now(),autorizacion_id_operacion=p_id_operacion where id_venta=p_id_venta;
update public.parametros set valor=v.precio_usd_lb where nombre='PRECIO_LB_DEFAULT'; if v.peso_vivo_real and v.rendimiento_pct>0 and v.rendimiento_pct<=150 then update public.parametros set valor=v.rendimiento_pct where nombre='RENDIMIENTO_PCT'; end if;
return json_build_object('ok',true,'vivas_restantes',n-v.aves_vendidas); end $$;
revoke all on function public.crear_venta(text,text,date,int,numeric,numeric,text,text,uuid,text,text,text,boolean,jsonb) from public,anon; grant execute on function public.crear_venta(text,text,date,int,numeric,numeric,text,text,uuid,text,text,text,boolean,jsonb) to authenticated;
revoke all on function public.autorizar_venta(text,uuid) from public,anon; grant execute on function public.autorizar_venta(text,uuid) to authenticated;
create or replace view public.v_ventas_op as select id_venta,id_lote,fecha,cliente,telefono,lugar_entrega,aves_vendidas,forma_pago,estado_venta,entregado,autorizado_por,autorizado_en,motivo_anulacion,factura,obs,created_at from public.ventas where public.usuario_activo() and not public.es_admin();
revoke all on public.v_ventas_op from public,anon; grant select on public.v_ventas_op to authenticated;
create or replace view public.v_ventas_admin as select * from public.ventas where public.usuario_activo() and public.es_admin(); revoke all on public.v_ventas_admin from public,anon; grant select on public.v_ventas_admin to authenticated;
revoke select on public.ventas from authenticated;
grant select(id_venta,id_lote,fecha,cliente,telefono,lugar_entrega,aves_vendidas,forma_pago,estado_venta,entregado,autorizado_por,autorizado_en,motivo_anulacion,factura,obs,created_by,created_at) on public.ventas to authenticated;

create table if not exists public.compras_alimento(id_compra text primary key default gen_random_uuid()::text,fecha date not null,tipo_alimento text not null check(tipo_alimento in ('Preinicial','Inicial','Crecimiento','Engorde','Finalizador')),cantidad numeric not null check(cantidad>0),unidad text not null check(unidad in ('lb','bulto')),lb_por_bulto numeric not null default 100 check(lb_por_bulto>0),cantidad_lb numeric generated always as (cantidad*case when unidad='bulto' then lb_por_bulto else 1 end) stored,costo_total numeric(12,2) not null check(costo_total>0),costo_lb numeric(12,6) generated always as (costo_total/(cantidad*case when unidad='bulto' then lb_por_bulto else 1 end)) stored,proveedor text,obs text,id_operacion uuid not null unique,created_by uuid not null default auth.uid(),created_at timestamptz not null default now());
alter table public.compras_alimento enable row level security;
revoke all on public.compras_alimento from public,anon;
grant select,insert,update,delete on public.compras_alimento to authenticated;
drop policy if exists compras_alimento_admin on public.compras_alimento; create policy compras_alimento_admin on public.compras_alimento for all to authenticated using(public.es_admin() and public.usuario_activo()) with check(public.es_admin() and public.usuario_activo() and created_by=auth.uid());
create or replace view public.v_compras_alimento_admin as select * from public.compras_alimento where public.es_admin() and public.usuario_activo(); revoke all on public.v_compras_alimento_admin from public,anon; grant select on public.v_compras_alimento_admin to authenticated;
create or replace view public.v_bodega_alimento as select tipo_alimento,coalesce((select sum(cantidad_lb) from public.compras_alimento c where c.tipo_alimento=t.tipo_alimento),0)-coalesce((select sum(e.cantidad_lb) from public.entregas_alimento e where e.tipo_alimento=t.tipo_alimento),0) saldo_lb,case when public.es_admin() then (select sum(costo_total)/nullif(sum(cantidad_lb),0) from public.compras_alimento c where c.tipo_alimento=t.tipo_alimento) else null end costo_promedio_lb from (select unnest(array['Preinicial','Inicial','Crecimiento','Engorde','Finalizador']) tipo_alimento)t where public.usuario_activo(); revoke all on public.v_bodega_alimento from public,anon; grant select on public.v_bodega_alimento to authenticated;
alter table public.entregas_alimento alter column costo_lb drop not null; alter table public.entregas_alimento alter column costo_lb drop default;
grant insert on public.entregas_alimento to authenticated;
drop policy if exists alimento_insert on public.entregas_alimento;
create policy alimento_insert on public.entregas_alimento for insert to authenticated with check(public.usuario_activo() and created_by=auth.uid() and (public.es_admin() or costo_lb is null or costo_lb=0) and exists(select 1 from public.lotes l where l.id_lote=entregas_alimento.id_lote and l.estado='Activo'));
