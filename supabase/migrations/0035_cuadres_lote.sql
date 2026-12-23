-- 0035: cuadre por lote. Compara lo que debe haber (aves y dinero de ventas) con lo que se contó. Re-ejecutable.
-- Cada conteo es una fila y no se edita ni se borra desde la app. El operario solo cuenta y ve aves.
create table if not exists public.cuadres_lote (
  id uuid primary key default gen_random_uuid(),
  id_lote text not null references public.lotes(id_lote) on update cascade on delete cascade,
  parte text not null check (parte in ('Aves', 'Dinero')),
  esperado numeric(12,2) not null,
  contado numeric(12,2) not null check (contado >= 0),
  diferencia numeric(12,2) generated always as (contado - esperado) stored,
  obs text,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  id_operacion uuid not null,
  unique (id_operacion, parte),
  check (parte = 'Dinero' or contado = trunc(contado))
);
create index if not exists cuadres_lote_lote_idx on public.cuadres_lote (id_lote, created_at desc);

alter table public.cuadres_lote enable row level security;
revoke all on public.cuadres_lote from public, anon, authenticated;
-- Sin políticas: se lee con v_cuadres y se escribe con registrar_cuadre.

create or replace view public.v_cuadres as
select c.id, c.id_lote, c.parte, c.esperado, c.contado, c.diferencia, c.obs, c.created_at, p.nombre
from public.cuadres_lote c left join public.perfiles p on p.id = c.created_by
where public.usuario_activo() and (c.parte = 'Aves' or public.es_admin());
revoke all on public.v_cuadres from public, anon, authenticated;
grant select on public.v_cuadres to authenticated;

-- p_vio_*: lo esperado que mostraba la pantalla. Si cambió mientras se contaba, se pide revisar de nuevo.
create or replace function public.registrar_cuadre(
  p_id_lote text, p_aves integer, p_dinero numeric, p_vio_aves integer, p_vio_dinero numeric, p_obs text, p_id_operacion uuid
) returns json
language plpgsql security definer set search_path = public as $$
declare
  v_aves integer;
  v_dinero numeric(12,2);
begin
  if not coalesce(public.usuario_activo(), false) then raise exception 'GRANJA: Tu usuario no está activo'; end if;
  if p_dinero is not null and not coalesce(public.es_admin(), false) then raise exception 'GRANJA: Solo el administrador puede cuadrar el dinero'; end if;
  if p_id_operacion is null then raise exception 'GRANJA: Falta el identificador de la operación'; end if;
  if p_aves is null and p_dinero is null then raise exception 'GRANJA: Escribe cuántas aves contaste o cuánto dinero tienes'; end if;
  if p_aves < 0 or p_aves > 1000000 then raise exception 'GRANJA: La cantidad de aves no es válida'; end if;
  if p_dinero < 0 or p_dinero > 10000000 or p_dinero <> round(p_dinero, 2) then raise exception 'GRANJA: El monto no es válido'; end if;
  perform 1 from public.lotes where id_lote = p_id_lote for update;
  if not found then raise exception 'GRANJA: El lote no existe'; end if;
  if exists (select 1 from public.cuadres_lote where id_operacion = p_id_operacion) then
    return json_build_object('ok', true, 'repetido', true);
  end if;

  if p_aves is not null then
    v_aves := public.aves_vivas(p_id_lote);
    if p_vio_aves is distinct from v_aves then raise exception 'GRANJA: Las aves del lote cambiaron mientras contabas. Revisa el cuadre y guarda de nuevo'; end if;
    insert into public.cuadres_lote (id_lote, parte, esperado, contado, obs, created_by, id_operacion)
    values (p_id_lote, 'Aves', v_aves, p_aves, nullif(left(trim(p_obs), 300), ''), auth.uid(), p_id_operacion);
  end if;

  if p_dinero is not null then
    -- Cobrado de las ventas autorizadas: total menos lo que aún deben. Anuladas y por autorizar quedan fuera.
    select coalesce(sum(v.ingreso_usd - greatest(0, v.ingreso_usd - coalesce((select sum(p.monto) from public.pagos_venta p where p.id_venta = v.id_venta), 0))), 0)
      into v_dinero from public.ventas v where v.id_lote = p_id_lote and v.estado_venta = 'Autorizada';
    if p_vio_dinero is distinct from v_dinero then raise exception 'GRANJA: Las ventas del lote cambiaron mientras contabas. Revisa el cuadre y guarda de nuevo'; end if;
    insert into public.cuadres_lote (id_lote, parte, esperado, contado, obs, created_by, id_operacion)
    values (p_id_lote, 'Dinero', v_dinero, p_dinero, nullif(left(trim(p_obs), 300), ''), auth.uid(), p_id_operacion);
  end if;
  return json_build_object('ok', true, 'repetido', false);
end $$;
revoke all on function public.registrar_cuadre(text, integer, numeric, integer, numeric, text, uuid) from public, anon;
grant execute on function public.registrar_cuadre(text, integer, numeric, integer, numeric, text, uuid) to authenticated;

drop trigger if exists auditar_cuadres_lote on public.cuadres_lote;
create trigger auditar_cuadres_lote after insert or update or delete on public.cuadres_lote
  for each row execute function public.auditar('id_lote,parte');
