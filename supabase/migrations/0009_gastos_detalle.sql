-- Detalle estructurado de gastos; el acceso sigue limitado a administradores por RLS.
alter table public.gastos_lote
  add column if not exists cantidad numeric(12, 3),
  add column if not exists unidad text,
  add column if not exists precio_unit numeric(12, 4),
  add column if not exists proveedor text,
  add column if not exists obs text;

alter table public.gastos_lote
  drop constraint if exists gastos_lote_cantidad_no_negativa,
  add constraint gastos_lote_cantidad_no_negativa check (cantidad is null or cantidad >= 0),
  drop constraint if exists gastos_lote_precio_unit_no_negativo,
  add constraint gastos_lote_precio_unit_no_negativo check (precio_unit is null or precio_unit >= 0);

-- Evita conceder columnas monetarias al operario incluso si luego cambia la política de filas.
revoke all on public.gastos_lote from public, anon;
grant select, insert, update, delete on public.gastos_lote to authenticated;
