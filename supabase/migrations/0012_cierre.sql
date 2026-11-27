create table if not exists public.cierres_lote (
  id uuid primary key default gen_random_uuid(),
  id_lote text not null references public.lotes(id_lote),
  fecha_cierre date not null,
  resumen jsonb not null,
  aves_ajustadas integer not null default 0,
  id_operacion uuid not null unique,
  motivo_reapertura text,
  id_operacion_reapertura uuid unique,
  creado_por uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
alter table public.cierres_lote enable row level security;
revoke all on public.cierres_lote from public, anon, authenticated;
grant select on public.cierres_lote to authenticated;
drop policy if exists cierres_admin_lectura on public.cierres_lote;
create policy cierres_admin_lectura on public.cierres_lote for select to authenticated using (public.usuario_activo() and public.es_admin());

create or replace function public.cerrar_lote(p_id_lote text, p_fecha_cierre date, p_forzar boolean, p_id_operacion uuid)
returns json language plpgsql security definer set search_path=public as $$
declare l public.lotes%rowtype; vivas integer; bajas_n integer; vendidas integer; peso numeric; peso_vendido numeric; libras_producidas numeric; alimento numeric; gasto_ali numeric; pollitos numeric; sanidad_n numeric; gastos_n numeric; ingreso numeric; ingreso_extra numeric := 0; resumen jsonb; nueva_foto uuid;
begin
  if not public.es_admin() then raise exception 'GRANJA: Se requiere administrador'; end if;
  if p_id_operacion is null then raise exception 'GRANJA: Falta id_operacion'; end if;
  select * into l from public.lotes where id_lote=p_id_lote for update;
  if not found then raise exception 'GRANJA: Lote inexistente'; end if;
  if exists(select 1 from public.cierres_lote where id_operacion=p_id_operacion) then return json_build_object('ok',true,'repetido',true); end if;
  if l.estado <> 'Activo' then raise exception 'GRANJA: El lote ya está cerrado'; end if;
  if exists(select 1 from public.ventas where id_lote=p_id_lote and estado_venta='Progreso') then raise exception 'GRANJA: Hay ventas sin autorizar o anular'; end if;
  select public.aves_vivas(p_id_lote) into vivas;
  if vivas > 0 and not p_forzar then raise exception 'GRANJA: Quedan % aves vivas; confirme el ajuste para cerrar', vivas; end if;
  select count(*) into bajas_n from public.bajas where id_lote=p_id_lote;
  select coalesce(sum(aves_vendidas),0),coalesce(sum(peso_pesado_lb),0),coalesce(sum(ingreso_usd),0) into vendidas,peso_vendido,ingreso from public.ventas where id_lote=p_id_lote and estado_venta='Autorizada';
  select peso_prom_lb into peso from public.control_peso where id_lote=p_id_lote order by fecha desc, created_at desc limit 1;
  peso := coalesce(peso,0);
  libras_producidas := coalesce(peso_vendido,0) + case when p_forzar then 0 else peso*vivas end;
  select coalesce(sum(consumo_alimento_lb),0) into alimento from public.registro_diario where id_lote=p_id_lote;
  select coalesce(sum(cantidad_lb*costo_lb),0) into gasto_ali from public.entregas_alimento where id_lote=p_id_lote;
  select coalesce(l.costo_pollito_total,0) into pollitos;
  select coalesce(sum(monto_usd),0) into sanidad_n from public.sanidad where id_lote=p_id_lote;
  select coalesce(sum(monto),0) into gastos_n from public.gastos_lote where id_lote=p_id_lote;
  if to_regclass('public.ingresos_lote') is not null then
    execute 'select coalesce(sum(monto),0) from public.ingresos_lote where id_lote=$1' into ingreso_extra using p_id_lote;
  end if;
  resumen := jsonb_build_object('aves_iniciales',l.aves_iniciales,'bajas',bajas_n,'aves_vendidas',vendidas,'aves_ajustadas',case when p_forzar then vivas else 0 end,'peso_promedio_lb',peso,'libras_producidas',libras_producidas,'ica',case when libras_producidas>0 then alimento/libras_producidas else 0 end,'ingresos_ventas',ingreso,'ingresos_extra',ingreso_extra,'costo_pollitos',pollitos,'costo_alimento',gasto_ali,'costo_sanidad',sanidad_n,'gastos',gastos_n,'costo_total',pollitos+gasto_ali+sanidad_n+gastos_n,'utilidad',ingreso+ingreso_extra-pollitos-gasto_ali-sanidad_n-gastos_n,'costo_por_lb',case when libras_producidas>0 then (pollitos+gasto_ali+sanidad_n+gastos_n)/libras_producidas else 0 end);
  insert into public.cierres_lote(id_lote,fecha_cierre,resumen,aves_ajustadas,id_operacion) values(p_id_lote,p_fecha_cierre,resumen,case when p_forzar then vivas else 0 end,p_id_operacion) returning id into nueva_foto;
  update public.lotes set estado='Cerrado',fecha_cierre=p_fecha_cierre where id_lote=p_id_lote;
  return json_build_object('ok',true,'id_cierre',nueva_foto,'resumen',resumen);
end $$;
revoke all on function public.cerrar_lote(text,date,boolean,uuid) from public, anon;
grant execute on function public.cerrar_lote(text,date,boolean,uuid) to authenticated;

create or replace function public.reabrir_lote(p_id_lote text,p_motivo text,p_id_operacion uuid)
returns json language plpgsql security definer set search_path=public as $$
declare l public.lotes%rowtype;
begin
  if not public.es_admin() then raise exception 'GRANJA: Se requiere administrador'; end if;
  if nullif(trim(p_motivo),'') is null or p_id_operacion is null then raise exception 'GRANJA: Motivo e identificador de operación obligatorios'; end if;
  select * into l from public.lotes where id_lote=p_id_lote for update;
  if not found then raise exception 'GRANJA: Lote inexistente'; end if;
  if exists(select 1 from public.cierres_lote where id_operacion_reapertura=p_id_operacion) then return json_build_object('ok',true,'repetido',true); end if;
  if l.estado <> 'Cerrado' then raise exception 'GRANJA: El lote no está cerrado'; end if;
  update public.cierres_lote set motivo_reapertura=p_motivo,id_operacion_reapertura=p_id_operacion where id_lote=p_id_lote and motivo_reapertura is null;
  update public.lotes set estado='Activo',fecha_cierre=null where id_lote=p_id_lote;
  return json_build_object('ok',true);
end $$;
revoke all on function public.reabrir_lote(text,text,uuid) from public, anon;
grant execute on function public.reabrir_lote(text,text,uuid) to authenticated;
