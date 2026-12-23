-- 0034: colores de la app para todos los usuarios. Solo el superadministrador los cambia. Re-ejecutable.
-- Una sola fila; fondo y principal nulos = colores originales.
create table if not exists public.apariencia (
  id boolean primary key default true check (id),
  fondo text check (fondo ~ '^#[0-9a-f]{6}$'),
  principal text check (principal ~ '^#[0-9a-f]{6}$'),
  actualizado timestamptz not null default now(),
  check ((fondo is null) = (principal is null))
);
insert into public.apariencia (id) values (true) on conflict (id) do nothing;

alter table public.apariencia enable row level security;
revoke all on public.apariencia from public, anon, authenticated;
grant select on public.apariencia to authenticated;
drop policy if exists apariencia_leer on public.apariencia;
create policy apariencia_leer on public.apariencia for select to authenticated using (public.usuario_activo());
-- Sin políticas de escritura: solo se cambia con guardar_apariencia.

create or replace function public.guardar_apariencia(p_fondo text, p_principal text) returns json
language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.es_superadmin(), false) then raise exception 'GRANJA: Solo el superadministrador puede cambiar los colores'; end if;
  if (p_fondo is null) <> (p_principal is null)
     or (p_fondo is not null and (lower(p_fondo) !~ '^#[0-9a-f]{6}$' or lower(p_principal) !~ '^#[0-9a-f]{6}$')) then
    raise exception 'GRANJA: El color elegido no es válido';
  end if;
  update public.apariencia set fondo = lower(p_fondo), principal = lower(p_principal), actualizado = now() where id;
  return json_build_object('ok', true);
end $$;
revoke all on function public.guardar_apariencia(text, text) from public, anon;
grant execute on function public.guardar_apariencia(text, text) to authenticated;

drop trigger if exists auditar_apariencia on public.apariencia;
create trigger auditar_apariencia after insert or update or delete on public.apariencia
  for each row execute function public.auditar('id');
