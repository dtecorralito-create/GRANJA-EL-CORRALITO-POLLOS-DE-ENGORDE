-- 0023 · Pérdida o daño de alimento: su costo (lb × costo promedio de compra) se reparte como gasto
-- compartido entre los lotes ACTIVOS (categoría "Pérdida de alimento"). Re-ejecutable.

alter table public.ajustes_alimento add column if not exists criterio text;
alter table public.ajustes_alimento add column if not exists id_gasto_compartido uuid;

drop function if exists public.registrar_ajuste_alimento(date,text,numeric,text,numeric,text,text,uuid);
create or replace function public.registrar_ajuste_alimento(
  p_fecha date, p_tipo_alimento text, p_cantidad_lb numeric, p_motivo text,
  p_monto_recibido numeric, p_contraparte text, p_obs text, p_id_operacion uuid,
  p_criterio text default 'aves_vivas'
) returns json language plpgsql security definer set search_path = public as $$
declare
  v_saldo numeric;
  v_costo numeric;
  v_valor numeric;
  v_lotes text[];
  v_gasto json;
  v_id uuid;
begin
  if not public.es_admin() then raise exception 'GRANJA: Solo el administrador puede ajustar la bodega'; end if;
  if p_id_operacion is null then raise exception 'GRANJA: Falta id_operacion'; end if;
  if exists (select 1 from public.ajustes_alimento where id_operacion = p_id_operacion) then
    return json_build_object('ok', true, 'repetido', true);
  end if;
  if p_cantidad_lb is null or p_cantidad_lb <= 0 then raise exception 'GRANJA: La cantidad debe ser mayor que cero'; end if;
  if p_motivo not in ('Pérdida o daño','Devolución al proveedor','Venta') then raise exception 'GRANJA: Motivo inválido'; end if;
  if coalesce(p_monto_recibido, 0) < 0 then raise exception 'GRANJA: El monto no puede ser negativo'; end if;
  if coalesce(p_criterio, 'aves_vivas') not in ('aves_vivas','partes_iguales') then raise exception 'GRANJA: Criterio de reparto inválido'; end if;
  perform pg_advisory_xact_lock(hashtext('bodega:' || p_tipo_alimento));
  v_saldo := public.saldo_bodega(p_tipo_alimento);
  if p_cantidad_lb > v_saldo then
    raise exception 'GRANJA: Solo hay % lb de % en bodega', round(v_saldo, 2), p_tipo_alimento;
  end if;
  select sum(costo_total) / nullif(sum(cantidad_lb), 0) into v_costo from public.compras_alimento where tipo_alimento = p_tipo_alimento;
  insert into public.ajustes_alimento (fecha, tipo_alimento, cantidad_lb, motivo, costo_lb, monto_recibido, contraparte, obs, id_operacion, created_by, criterio)
  values (p_fecha, p_tipo_alimento, p_cantidad_lb, p_motivo, v_costo, round(coalesce(p_monto_recibido, 0), 2),
          nullif(trim(coalesce(p_contraparte, '')), ''), nullif(trim(coalesce(p_obs, '')), ''), p_id_operacion, auth.uid(),
          case when p_motivo = 'Pérdida o daño' then coalesce(p_criterio, 'aves_vivas') end)
  returning id_ajuste into v_id;

  -- Pérdida o daño: el costo se reparte entre los lotes activos.
  v_valor := round(p_cantidad_lb * coalesce(v_costo, 0), 2);
  if p_motivo = 'Pérdida o daño' and v_valor >= 0.01 then
    select array_agg(id_lote order by id_lote) into v_lotes from public.lotes where estado = 'Activo';
    if v_lotes is not null then
      v_gasto := public.registrar_gasto_compartido(
        p_fecha, 'Pérdida de alimento',
        'Pérdida de ' || round(p_cantidad_lb, 2) || ' lb de ' || p_tipo_alimento,
        p_cantidad_lb, 'lb', round(v_costo, 4), v_valor, null, null, 'Pagado',
        coalesce(p_criterio, 'aves_vivas'), nullif(trim(coalesce(p_obs, '')), ''), v_lotes,
        md5(p_id_operacion::text || ':perdida')::uuid);
      update public.ajustes_alimento set id_gasto_compartido = (v_gasto ->> 'id_gasto_compartido')::uuid where id_ajuste = v_id;
    end if;
  end if;
  return json_build_object('ok', true, 'repetido', false, 'saldo_restante', round(v_saldo - p_cantidad_lb, 2),
                           'valor_perdida', case when p_motivo = 'Pérdida o daño' then v_valor end,
                           'lotes', coalesce(cardinality(v_lotes), 0));
end $$;
revoke all on function public.registrar_ajuste_alimento(date,text,numeric,text,numeric,text,text,uuid,text) from public, anon;
grant execute on function public.registrar_ajuste_alimento(date,text,numeric,text,numeric,text,text,uuid,text) to authenticated;

-- Si se borra el ajuste, también su gasto repartido.
create or replace function public.borrar_gasto_de_ajuste() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.id_gasto_compartido is not null then
    delete from public.gastos_lote where id_gasto_compartido = old.id_gasto_compartido;
    delete from public.gastos_compartidos where id_gasto_compartido = old.id_gasto_compartido;
  end if;
  return old;
end $$;
revoke all on function public.borrar_gasto_de_ajuste() from public, anon, authenticated;
drop trigger if exists ajustes_borrar_gasto on public.ajustes_alimento;
create trigger ajustes_borrar_gasto after delete on public.ajustes_alimento
  for each row execute function public.borrar_gasto_de_ajuste();
