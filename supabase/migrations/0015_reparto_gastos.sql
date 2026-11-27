-- Gastos de granja con cabecera y reparto atómico por lote.
alter table public.gastos_lote add column if not exists id_gasto_compartido uuid null;
create table if not exists public.gastos_compartidos (
 id_gasto_compartido uuid primary key default gen_random_uuid(), fecha date not null, categoria text not null, descripcion text not null,
 cantidad numeric(12,3), unidad text, precio_unit numeric(12,4), monto numeric(12,2) not null check(monto>0), proveedor text,
 num_factura text, estado text not null check(estado in ('Pagado','Pendiente')), criterio text not null check(criterio in ('aves_vivas','partes_iguales')),
 obs text, id_operacion uuid not null unique, created_by uuid not null default auth.uid(), created_at timestamptz not null default now()
);
alter table public.gastos_compartidos enable row level security;
revoke all on public.gastos_compartidos from public, anon;
grant select, insert, delete on public.gastos_compartidos to authenticated;
create policy gastos_compartidos_admin on public.gastos_compartidos for all to authenticated using(public.es_admin()) with check(public.es_admin());
create index if not exists gastos_lote_compartido_idx on public.gastos_lote(id_gasto_compartido);
create or replace function public.registrar_gasto_compartido(p_fecha date,p_categoria text,p_descripcion text,p_cantidad numeric,p_unidad text,p_precio_unit numeric,p_monto numeric,p_proveedor text,p_num_factura text,p_estado text,p_criterio text,p_obs text,p_ids_lote text[],p_id_operacion uuid)
returns json language plpgsql security invoker set search_path=public as $$
declare v_id uuid; v_lote record; v_total numeric; v_parte numeric; v_acum numeric:=0; v_peso numeric; v_suma numeric; v_n integer; v_i integer:=0; v_repetido boolean:=false;
begin
 if not public.es_admin() then raise exception 'GRANJA: Solo el administrador puede registrar gastos compartidos'; end if;
 if p_monto<=0 or cardinality(p_ids_lote)=0 or p_id_operacion is null then raise exception 'GRANJA: Datos de gasto compartido inválidos'; end if;
 if p_criterio not in ('aves_vivas','partes_iguales') then raise exception 'GRANJA: Criterio inválido'; end if;
 perform 1 from public.lotes where id_lote=any(p_ids_lote) order by id_lote for update;
 if exists(select 1 from unnest(p_ids_lote) x(id) left join public.lotes l on l.id_lote=x.id where l.id_lote is null or l.estado<>'Activo') then raise exception 'GRANJA: Todos los lotes deben estar activos'; end if;
 select id_gasto_compartido into v_id from public.gastos_compartidos where id_operacion=p_id_operacion;
 if v_id is not null then return json_build_object('ok',true,'repetido',true,'id_gasto_compartido',v_id); end if;
 select count(*),sum(case when p_criterio='partes_iguales' then 1 else greatest(public.aves_vivas(id),0) end) into v_n,v_suma from unnest(p_ids_lote) x(id);
 if v_n=0 or v_suma<=0 then raise exception 'GRANJA: No hay aves vivas para repartir'; end if;
 insert into public.gastos_compartidos(fecha,categoria,descripcion,cantidad,unidad,precio_unit,monto,proveedor,num_factura,estado,criterio,obs,id_operacion)
 values(p_fecha,p_categoria,p_descripcion,p_cantidad,p_unidad,p_precio_unit,round(p_monto,2),p_proveedor,p_num_factura,p_estado,p_criterio,p_obs,p_id_operacion) returning id_gasto_compartido into v_id;
 for v_lote in select x.id, case when p_criterio='partes_iguales' then 1 else greatest(public.aves_vivas(x.id),0) end peso from unnest(p_ids_lote) with ordinality x(id,ord) order by x.ord loop
   v_i:=v_i+1; v_parte:=case when v_i=v_n then round(p_monto,2)-v_acum else round(round(p_monto,2)*v_lote.peso/v_suma,2) end; v_acum:=v_acum+v_parte;
   insert into public.gastos_lote(id_gasto,id_lote,fecha,categoria,descripcion,monto,estado,id_operacion,created_by,cantidad,unidad,precio_unit,proveedor,obs,id_gasto_compartido,num_factura)
   values('GC-'||v_id::text||'-'||v_lote.id,v_lote.id,p_fecha,p_categoria,p_descripcion,v_parte,p_estado,p_id_operacion,auth.uid(),case when p_cantidad is null then null else round(p_cantidad*v_parte/p_monto,3) end,p_unidad,p_precio_unit,p_proveedor,p_obs,v_id,p_num_factura);
 end loop;
 return json_build_object('ok',true,'repetido',false,'id_gasto_compartido',v_id);
end $$;
revoke all on function public.registrar_gasto_compartido(date,text,text,numeric,text,numeric,numeric,text,text,text,text,text,text[],uuid) from public,anon;
grant execute on function public.registrar_gasto_compartido(date,text,text,numeric,text,numeric,numeric,text,text,text,text,text,text[],uuid) to authenticated;
create or replace function public.borrar_gasto_compartido(p_id_gasto_compartido uuid) returns json language plpgsql security invoker set search_path=public as $$
begin
 if not public.es_admin() then raise exception 'GRANJA: Solo el administrador puede borrar gastos compartidos'; end if;
 delete from public.gastos_lote where id_gasto_compartido=p_id_gasto_compartido;
 delete from public.gastos_compartidos where id_gasto_compartido=p_id_gasto_compartido;
 return json_build_object('ok',true);
end $$;
revoke all on function public.borrar_gasto_compartido(uuid) from public,anon;
grant execute on function public.borrar_gasto_compartido(uuid) to authenticated;

