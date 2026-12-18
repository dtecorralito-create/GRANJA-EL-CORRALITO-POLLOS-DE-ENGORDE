-- 0029: cargo de envío en la venta. Se guarda aparte (envio_usd) y se suma al total cobrado (ingreso_usd);
-- el precio por libra del pollo no cambia. Solo el administrador ve montos.
-- Re-ejecutable.

alter table public.ventas add column if not exists envio_usd numeric(12,2) not null default 0;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'ventas_envio_usd_check') then
    alter table public.ventas add constraint ventas_envio_usd_check check (envio_usd >= 0);
  end if;
end $$;
grant insert (envio_usd), update (envio_usd), references (envio_usd) on public.ventas to authenticated;

drop function if exists public.crear_venta(text,text,date,integer,numeric,numeric,text,text,uuid,text,text,text,boolean,jsonb,numeric,text,jsonb);

create or replace function public.crear_venta(
  p_id_venta text, p_id_lote text, p_fecha date, p_aves integer, p_peso numeric, p_precio numeric, p_forma text,
  p_cliente text default 'Consumidor final', p_id_operacion uuid default null, p_telefono text default null,
  p_lugar_entrega text default null, p_obs text default null, p_entregado boolean default false,
  p_pesos jsonb default null, p_importe_total numeric default null, p_tipo text default 'Vivo',
  p_preventa jsonb default null, p_envio numeric default 0)
returns json language plpgsql security definer set search_path to 'public' as $function$
declare l public.lotes%rowtype; ingreso numeric(12,2); n int; prom numeric; vivo numeric; merma numeric; rend numeric; real boolean;
  con_lista boolean := p_preventa is not null and jsonb_typeof(p_preventa) = 'array' and jsonb_array_length(p_preventa) > 0;
  base int;
begin
if not public.usuario_activo() then raise exception 'GRANJA: Usuario inactivo'; end if;
if p_id_operacion is null then raise exception 'GRANJA: Falta id_operacion'; end if;
if coalesce(p_tipo,'') not in ('Vivo','Procesado') then raise exception 'GRANJA: Tipo de producto inválido'; end if;
if p_aves is null or p_aves<=0 then raise exception 'GRANJA: Las aves deben ser mayores que cero'; end if;
if p_peso is null or p_peso<=0 then raise exception 'GRANJA: El peso debe ser mayor que cero'; end if;
if p_precio is null or p_precio<0 then raise exception 'GRANJA: El precio no puede ser negativo'; end if;
if p_forma is null or p_forma not in ('Efectivo','Transferencia','Crédito') then raise exception 'GRANJA: Forma de pago inválida'; end if;
if p_importe_total is not null and p_importe_total < 0 then raise exception 'GRANJA: El importe no puede ser negativo'; end if;
if coalesce(p_envio,0) < 0 then raise exception 'GRANJA: El envío no puede ser negativo'; end if;
select * into l from public.lotes where id_lote=p_id_lote for update;
if not found or l.estado<>'Activo' then raise exception 'GRANJA: Lote inexistente o cerrado'; end if;
if exists(select 1 from public.ventas where id_operacion=p_id_operacion) then return json_build_object('ok',true,'repetido',true); end if;
n:=public.aves_vivas(p_id_lote); if p_aves>n then raise exception 'GRANJA: Solo hay % aves vivas en el lote %',n,p_id_lote; end if;

if con_lista then
  if jsonb_array_length(p_preventa) > 2000 then raise exception 'GRANJA: El pesaje preventa admite hasta 2000 aves'; end if;
  if exists(select 1 from jsonb_array_elements(p_preventa) e where jsonb_typeof(e)<>'number' or (e::text)::numeric<=0 or (e::text)::numeric>=30) then
    raise exception 'GRANJA: Cada peso preventa debe ser mayor que 0 y menor que 30 lb';
  end if;
  select coalesce(max(num_ave),0) into base from public.pesaje_individual where id_lote=p_id_lote;
  insert into public.pesaje_individual(id_lote,fecha_pesaje,num_ave,peso_vivo_lb,es_outlier,lote_faena,id_operacion,created_by)
  select p_id_lote, p_fecha, base+e.ord::int, round((e.v::text)::numeric,4), false, null, md5(p_id_operacion::text||':pv:'||e.ord)::uuid, auth.uid()
    from jsonb_array_elements(p_preventa) with ordinality e(v,ord);
  select avg(peso_vivo_lb),count(*) into prom,n from public.pesaje_individual
   where id_operacion in (select md5(p_id_operacion::text||':pv:'||o)::uuid from generate_series(1,jsonb_array_length(p_preventa)) o);
else
  select avg(peso_vivo_lb),count(*) into prom,n from public.pesaje_individual where id_lote=p_id_lote and lote_faena is null and not es_outlier;
end if;

real:=n>0 and p_tipo='Procesado'; vivo:=case when real then prom*p_aves else null end; merma:=case when real then vivo-p_peso else null end; rend:=case when real and vivo>0 then p_peso/vivo*100 else null end;
ingreso:=round(coalesce(p_importe_total, p_peso*p_precio),2) + round(coalesce(p_envio,0),2);
insert into public.ventas(id_venta,id_operacion,id_lote,fecha,aves_vendidas,peso_pesado_lb,pesos_json,precio_usd_lb,ingreso_usd,forma_pago,cliente,telefono,lugar_entrega,obs,entregado,created_by,peso_vivo_ref_lb,peso_vivo_real,merma_lb,merma_pct,rendimiento_pct,tipo_producto,envio_usd)
values(p_id_venta,p_id_operacion,p_id_lote,p_fecha,p_aves,p_peso,p_pesos,p_precio,ingreso,p_forma,coalesce(nullif(p_cliente,''),'Consumidor final'),p_telefono,p_lugar_entrega,p_obs,p_entregado,auth.uid(),vivo,real,merma,case when real and vivo>0 then merma/vivo*100 else null end,rend,p_tipo,round(coalesce(p_envio,0),2));
if p_forma in ('Efectivo','Transferencia') and ingreso>0 then insert into public.pagos_venta(id_pago,id_venta,fecha,monto,forma_pago,id_operacion,created_by) values('P-'||gen_random_uuid(),p_id_venta,p_fecha,ingreso,p_forma,gen_random_uuid(),auth.uid()); end if;
if con_lista then
  update public.pesaje_individual set lote_faena=p_id_venta
   where id_operacion in (select md5(p_id_operacion::text||':pv:'||o)::uuid from generate_series(1,jsonb_array_length(p_preventa)) o);
else
  update public.pesaje_individual set lote_faena=p_id_venta where id_lote=p_id_lote and lote_faena is null and not es_outlier and id_registro in (select id_registro from public.pesaje_individual where id_lote=p_id_lote and lote_faena is null and not es_outlier order by fecha_pesaje,created_at limit p_aves);
end if;
return json_build_object('ok',true,'ingreso_usd',ingreso,'peso_vivo_real',real,'merma_lb',merma,'merma_pct',case when real and vivo>0 then merma/vivo*100 else null end,'rendimiento_pct',rend,'preventa',case when con_lista then n else 0 end,'envio_usd',round(coalesce(p_envio,0),2));
end $function$;

revoke all on function public.crear_venta(text,text,date,integer,numeric,numeric,text,text,uuid,text,text,text,boolean,jsonb,numeric,text,jsonb,numeric) from public, anon;
grant execute on function public.crear_venta(text,text,date,integer,numeric,numeric,text,text,uuid,text,text,text,boolean,jsonb,numeric,text,jsonb,numeric) to authenticated;

-- Solo la vista del administrador muestra el envío (es dinero).
do $$
declare def text;
begin
  def := pg_get_viewdef('public.v_ventas_admin'::regclass);
  if position('envio_usd' in def) = 0 then
    def := regexp_replace(def, '\s+FROM ventas', ', envio_usd' || chr(10) || '   FROM ventas');
    if position('envio_usd' in def) = 0 then raise exception 'No se pudo adaptar v_ventas_admin'; end if;
    execute 'create or replace view public.v_ventas_admin as ' || def;
  end if;
end $$;
