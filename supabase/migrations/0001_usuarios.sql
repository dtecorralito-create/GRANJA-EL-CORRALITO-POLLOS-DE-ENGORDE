create table if not exists public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null,
  correo text not null,
  rol text not null default 'operario' check (rol in ('admin','operario')),
  activo boolean not null default true,
  created_at timestamptz default now(),
  created_by uuid
);
create or replace function public.usuario_activo() returns boolean language sql stable security definer set search_path = public as $$ select exists(select 1 from public.perfiles where id=auth.uid() and activo) $$;
create or replace function public.es_admin() returns boolean language sql stable security definer set search_path = public as $$ select exists(select 1 from public.perfiles where id=auth.uid() and activo and rol='admin') $$;
alter table public.perfiles enable row level security;
drop policy if exists perfiles_select on public.perfiles;
create policy perfiles_select on public.perfiles for select to authenticated using ((id=auth.uid() and public.usuario_activo()) or public.es_admin());
drop policy if exists perfiles_insert_admin on public.perfiles;
create policy perfiles_insert_admin on public.perfiles for insert to authenticated with check (public.es_admin());
drop policy if exists perfiles_update_admin on public.perfiles;
create policy perfiles_update_admin on public.perfiles for update to authenticated using (public.es_admin()) with check (public.es_admin() and (id <> auth.uid() or (rol = 'admin' and activo)));
revoke all on public.perfiles from anon;
-- Primer administrador:
-- insert into public.perfiles (id, nombre, correo, rol) select id, 'Administrador', email, 'admin' from auth.users where email = 'CAMBIAR@correo' on conflict (id) do update set rol='admin', activo=true;
