create table if not exists public.lotes (
  id_lote text primary key,
  fecha_ingreso date not null,
  aves_iniciales integer not null check (aves_iniciales > 0),
  genetica text not null check (genetica in ('Cobb 500', 'Ross 308', 'Hubbard', 'Arbor Acres')),
  galpon text,
  area_m2 numeric check (area_m2 is null or area_m2 > 0),
  dias_objetivo integer not null default 45 check (dias_objetivo between 20 and 90),
  costo_pollito_total numeric(12,2) not null default 0 check (costo_pollito_total >= 0),
  peso_inicial_lb numeric check (peso_inicial_lb is null or peso_inicial_lb >= 0),
  proveedor text,
  estado text not null default 'Activo' check (estado in ('Activo', 'Cerrado')),
  fecha_cierre date,
  obs text,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

create index if not exists lotes_estado_fecha_ingreso_idx on public.lotes (estado, fecha_ingreso);
alter table public.lotes enable row level security;
drop policy if exists lotes_select_activo on public.lotes;
create policy lotes_select_activo on public.lotes for select to authenticated using (public.usuario_activo());
drop policy if exists lotes_insert_activo on public.lotes;
create policy lotes_insert_activo on public.lotes for insert to authenticated with check (public.usuario_activo() and estado = 'Activo' and fecha_cierre is null and created_by = auth.uid());
drop policy if exists lotes_update_admin on public.lotes;
create policy lotes_update_admin on public.lotes for update to authenticated using (public.es_admin()) with check (public.es_admin());
revoke all on public.lotes from anon;
-- DINERO PROTEGIDO EN LA BASE: nadie lee costo_pollito_total directamente de la tabla (permiso por columna).
-- Todos leen por la vista v_lotes, que solo muestra el costo al admin activo.
revoke select on public.lotes from authenticated;
grant select (id_lote, fecha_ingreso, aves_iniciales, genetica, galpon, area_m2, dias_objetivo,
              peso_inicial_lb, proveedor, estado, fecha_cierre, obs, created_by, created_at)
  on public.lotes to authenticated;
grant insert, update on public.lotes to authenticated;

-- La vista corre con los permisos de su dueño (para poder leer el costo) y por eso repite el filtro de RLS:
-- solo usuarios activos ven filas, y solo el admin ve el costo.
drop view if exists public.v_lotes;
create view public.v_lotes as
select id_lote, fecha_ingreso, aves_iniciales, genetica, galpon, area_m2,
  dias_objetivo,
  case when public.es_admin() then costo_pollito_total else null end as costo_pollito_total,
  peso_inicial_lb, proveedor, estado, fecha_cierre, obs, created_by, created_at
from public.lotes
where public.usuario_activo();
revoke all on public.v_lotes from anon, public;
grant select on public.v_lotes to authenticated;
