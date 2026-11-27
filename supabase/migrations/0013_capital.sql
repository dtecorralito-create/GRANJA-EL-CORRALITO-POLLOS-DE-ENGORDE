create table if not exists public.capital_movimientos (
  id text primary key default gen_random_uuid()::text,
  fecha date not null,
  tipo text not null check (tipo in ('Aporte de capital','Retiro Dueño','Devolución Dueño','Préstamo recibido','Pago de préstamo','Ingreso extra')),
  monto numeric(12,2) not null check (monto > 0),
  concepto text not null check (length(trim(concepto)) > 0),
  obs text,
  id_operacion uuid not null unique,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.capital_movimientos enable row level security;
revoke all on public.capital_movimientos from public, anon, authenticated;
grant select, insert on public.capital_movimientos to authenticated;
drop policy if exists capital_admin_select on public.capital_movimientos;
create policy capital_admin_select on public.capital_movimientos for select to authenticated
  using (public.usuario_activo() and public.es_admin());
drop policy if exists capital_admin_insert on public.capital_movimientos;
create policy capital_admin_insert on public.capital_movimientos for insert to authenticated
  with check (public.usuario_activo() and public.es_admin() and created_by = auth.uid());
create index if not exists capital_movimientos_fecha_idx on public.capital_movimientos(fecha desc);
