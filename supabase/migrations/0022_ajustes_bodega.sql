-- 0022 · Ajustes de bodega: sacar alimento por pérdida/daño, devolución al proveedor o venta.
-- Saldo de bodega = compras − entregas − ajustes. Solo admin. Re-ejecutable.

create table if not exists public.ajustes_alimento (
  id_ajuste uuid primary key default gen_random_uuid(),
  fecha date not null,
  tipo_alimento text not null check (tipo_alimento in ('Preinicial','Inicial','Crecimiento','Engorde','Finalizador')),
  cantidad_lb numeric not null check (cantidad_lb > 0),
  motivo text not null check (motivo in ('Pérdida o daño','Devolución al proveedor','Venta')),
  costo_lb numeric,                 -- costo promedio de compra al momento del ajuste (valor de lo que sale)
  monto_recibido numeric(12,2) not null default 0 check (monto_recibido >= 0), -- dinero de la venta o del reembolso
  contraparte text,                 -- proveedor (devolución) o cliente (venta)
  obs text,
  id_operacion uuid not null unique,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
alter table public.ajustes_alimento enable row level security;
revoke all on public.ajustes_alimento from public, anon, authenticated;
grant select, delete on public.ajustes_alimento to authenticated;
drop policy if exists ajustes_admin_leer on public.ajustes_alimento;
create policy ajustes_admin_leer on public.ajustes_alimento for select to authenticated using (public.es_admin());
drop policy if exists ajustes_admin_borrar on public.ajustes_alimento;
create policy ajustes_admin_borrar on public.ajustes_alimento for delete to authenticated using (public.es_admin());

drop trigger if exists auditar_ajustes_alimento on public.ajustes_alimento;
create trigger auditar_ajustes_alimento after insert or update or delete on public.ajustes_alimento
  for each row execute function public.auditar('id_ajuste');

-- Saldo de un tipo de alimento en bodega.
create or replace function public.saldo_bodega(p_tipo text) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce((select sum(cantidad_lb) from public.compras_alimento where tipo_alimento = p_tipo), 0)
       - coalesce((select sum(cantidad_lb) from public.entregas_alimento where tipo_alimento = p_tipo), 0)
       - coalesce((select sum(cantidad_lb) from public.ajustes_alimento where tipo_alimento = p_tipo), 0)
$$;
revoke all on function public.saldo_bodega(text) from public, anon;
grant execute on function public.saldo_bodega(text) to authenticated;

-- Registrar un ajuste (atómico: bloquea el tipo de alimento para que dos personas no saquen el mismo saldo).
create or replace function public.registrar_ajuste_alimento(
  p_fecha date, p_tipo_alimento text, p_cantidad_lb numeric, p_motivo text,
  p_monto_recibido numeric, p_contraparte text, p_obs text, p_id_operacion uuid
) returns json language plpgsql security definer set search_path = public as $$
declare
  v_saldo numeric;
  v_costo numeric;
begin
  if not public.es_admin() then raise exception 'GRANJA: Solo el administrador puede ajustar la bodega'; end if;
  if p_id_operacion is null then raise exception 'GRANJA: Falta id_operacion'; end if;
  if exists (select 1 from public.ajustes_alimento where id_operacion = p_id_operacion) then
    return json_build_object('ok', true, 'repetido', true);
  end if;
  if p_cantidad_lb is null or p_cantidad_lb <= 0 then raise exception 'GRANJA: La cantidad debe ser mayor que cero'; end if;
  if p_motivo not in ('Pérdida o daño','Devolución al proveedor','Venta') then raise exception 'GRANJA: Motivo inválido'; end if;
  if coalesce(p_monto_recibido, 0) < 0 then raise exception 'GRANJA: El monto no puede ser negativo'; end if;
  perform pg_advisory_xact_lock(hashtext('bodega:' || p_tipo_alimento));
  v_saldo := public.saldo_bodega(p_tipo_alimento);
  if p_cantidad_lb > v_saldo then
    raise exception 'GRANJA: Solo hay % lb de % en bodega', round(v_saldo, 2), p_tipo_alimento;
  end if;
  select sum(costo_total) / nullif(sum(cantidad_lb), 0) into v_costo from public.compras_alimento where tipo_alimento = p_tipo_alimento;
  insert into public.ajustes_alimento (fecha, tipo_alimento, cantidad_lb, motivo, costo_lb, monto_recibido, contraparte, obs, id_operacion, created_by)
  values (p_fecha, p_tipo_alimento, p_cantidad_lb, p_motivo, v_costo, round(coalesce(p_monto_recibido, 0), 2),
          nullif(trim(coalesce(p_contraparte, '')), ''), nullif(trim(coalesce(p_obs, '')), ''), p_id_operacion, auth.uid());
  return json_build_object('ok', true, 'repetido', false, 'saldo_restante', round(v_saldo - p_cantidad_lb, 2));
end $$;
revoke all on function public.registrar_ajuste_alimento(date,text,numeric,text,numeric,text,text,uuid) from public, anon;
grant execute on function public.registrar_ajuste_alimento(date,text,numeric,text,numeric,text,text,uuid) to authenticated;

-- La vista de bodega descuenta también los ajustes.
create or replace view public.v_bodega_alimento as
select t.tipo_alimento,
       public.saldo_bodega(t.tipo_alimento) as saldo_lb,
       case when public.es_admin() then (
         select sum(c.costo_total) / nullif(sum(c.cantidad_lb), 0) from public.compras_alimento c where c.tipo_alimento = t.tipo_alimento
       ) else null end as costo_promedio_lb
from (select unnest(array['Preinicial','Inicial','Crecimiento','Engorde','Finalizador']) as tipo_alimento) t
where public.usuario_activo();

-- El registro diario y la protección al borrar compras también restan los ajustes.
do $$
declare
  d text;
  nuevo text;
begin
  d := pg_get_functiondef('public.registrar_diario(text,text,date,numeric,text,numeric,numeric,numeric,numeric,text,uuid)'::regprocedure);
  nuevo := regexp_replace(d,
    'select coalesce\(sum\(cantidad_lb\),0\)-coalesce\(\(select sum\(e\.cantidad_lb\) from public\.entregas_alimento e where e\.tipo_alimento=p_tipo_alimento\),0\)\s+into saldo from public\.compras_alimento where tipo_alimento=p_tipo_alimento;',
    'saldo := public.saldo_bodega(p_tipo_alimento);');
  if nuevo = d and position('public.saldo_bodega(p_tipo_alimento)' in d) = 0 then
    raise exception 'No se encontró el cálculo de saldo en registrar_diario';
  end if;
  execute nuevo;

  d := pg_get_functiondef('public.proteger_borrado_compra_alimento()'::regprocedure);
  nuevo := regexp_replace(d,
    'select coalesce\(sum\(cantidad_lb\),0\)-coalesce\(\(select sum\(e\.cantidad_lb\) from public\.entregas_alimento e where e\.tipo_alimento=old\.tipo_alimento\),0\)\s+into stock from public\.compras_alimento c where c\.tipo_alimento=old\.tipo_alimento and c\.id_compra<>old\.id_compra;',
    'stock := public.saldo_bodega(old.tipo_alimento) - old.cantidad_lb;');
  if nuevo = d and position('public.saldo_bodega(old.tipo_alimento)' in d) = 0 then
    raise exception 'No se encontró el cálculo de saldo en proteger_borrado_compra_alimento';
  end if;
  execute nuevo;
end $$;
