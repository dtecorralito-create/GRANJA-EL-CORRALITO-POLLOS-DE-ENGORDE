-- 0019 · Notificaciones al celular (Web Push): suscripciones de cada teléfono e historial de avisos enviados.
-- Re-ejecutable.

create table if not exists public.push_suscripciones (
  id bigint generated always as identity primary key,
  usuario uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  dispositivo text,
  created_at timestamptz not null default now()
);
alter table public.push_suscripciones enable row level security;
revoke all on public.push_suscripciones from public, anon, authenticated;
grant select, insert, update, delete on public.push_suscripciones to authenticated;

-- Cada usuario activo gestiona sus propios teléfonos; el superadministrador puede leerlos todos para enviar avisos.
drop policy if exists push_leer on public.push_suscripciones;
create policy push_leer on public.push_suscripciones for select to authenticated
  using (public.usuario_activo() and (usuario = auth.uid() or public.es_superadmin()));
drop policy if exists push_insertar on public.push_suscripciones;
create policy push_insertar on public.push_suscripciones for insert to authenticated
  with check (public.usuario_activo() and usuario = auth.uid());
drop policy if exists push_actualizar on public.push_suscripciones;
create policy push_actualizar on public.push_suscripciones for update to authenticated
  using (usuario = auth.uid()) with check (public.usuario_activo() and usuario = auth.uid());
drop policy if exists push_borrar on public.push_suscripciones;
create policy push_borrar on public.push_suscripciones for delete to authenticated
  using (usuario = auth.uid() or public.es_superadmin());

create table if not exists public.avisos_enviados (
  id bigint generated always as identity primary key,
  fecha timestamptz not null default now(),
  enviado_por uuid not null default auth.uid(),
  titulo text not null check (length(titulo) between 1 and 80),
  mensaje text not null check (length(mensaje) between 1 and 300),
  destino text not null,
  enlace text,
  enviados integer not null default 0,
  fallidos integer not null default 0
);
alter table public.avisos_enviados enable row level security;
revoke all on public.avisos_enviados from public, anon, authenticated;
grant select, insert on public.avisos_enviados to authenticated;
drop policy if exists avisos_super_leer on public.avisos_enviados;
create policy avisos_super_leer on public.avisos_enviados for select to authenticated using (public.es_superadmin());
drop policy if exists avisos_super_insertar on public.avisos_enviados;
create policy avisos_super_insertar on public.avisos_enviados for insert to authenticated
  with check (public.es_superadmin() and enviado_por = auth.uid());

-- Los avisos enviados también quedan en la auditoría.
drop trigger if exists auditar_avisos_enviados on public.avisos_enviados;
create trigger auditar_avisos_enviados after insert or update or delete on public.avisos_enviados
  for each row execute function public.auditar('id');
