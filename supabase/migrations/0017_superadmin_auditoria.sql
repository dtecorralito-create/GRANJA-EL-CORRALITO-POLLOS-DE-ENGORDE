-- 0017 · Superadministrador, borrado lógico de usuarios, auditoría de movimientos y actividad.
-- Re-ejecutable.

-- 1) Perfiles: superadministrador y borrado lógico -------------------------------------------
alter table public.perfiles add column if not exists es_super boolean not null default false;
alter table public.perfiles add column if not exists eliminado boolean not null default false;

-- es_super no lo puede escribir ningún usuario de la app (solo se cambia desde la base).
revoke insert, update on public.perfiles from authenticated;
grant insert (id, nombre, correo, rol, activo, created_by) on public.perfiles to authenticated;
grant update (nombre, correo, rol, activo, eliminado) on public.perfiles to authenticated;
grant select (es_super, eliminado) on public.perfiles to authenticated;

-- La cuenta del dueño es la única superadministradora.
update public.perfiles p set es_super = (lower(u.email) = 'alexis20criollo@gmail.com')
from auth.users u where u.id = p.id;
update public.perfiles set rol = 'admin', activo = true, eliminado = false where es_super;

create or replace function public.es_superadmin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.perfiles where id = auth.uid() and es_super and activo and not eliminado)
$$;
revoke all on function public.es_superadmin() from public, anon;
grant execute on function public.es_superadmin() to authenticated;

-- Otros admins no pueden tocar la cuenta superadministradora.
drop policy if exists perfiles_update_admin on public.perfiles;
create policy perfiles_update_admin on public.perfiles for update to authenticated
  using (public.es_admin() and (not es_super or id = auth.uid()))
  with check (
    public.es_admin()
    and (id <> auth.uid() or (rol = 'admin' and activo))
    and (not es_super or (id = auth.uid() and rol = 'admin' and activo and not eliminado))
  );

-- Barrera extra en la base (también frente a funciones con privilegios): nadie más que el propio
-- superadministrador modifica o borra su perfil, y es_super no cambia desde la app.
create or replace function public.proteger_superadmin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then -- consola / servicio
    return coalesce(new, old);
  end if;
  if tg_op = 'DELETE' then
    if old.es_super then raise exception 'GRANJA: La cuenta del superadministrador está protegida'; end if;
    return old;
  end if;
  if new.es_super is distinct from old.es_super then
    raise exception 'GRANJA: No se puede cambiar el superadministrador desde la aplicación';
  end if;
  if old.es_super and auth.uid() <> old.id then
    raise exception 'GRANJA: La cuenta del superadministrador está protegida';
  end if;
  return new;
end $$;
drop trigger if exists perfiles_proteger_superadmin on public.perfiles;
create trigger perfiles_proteger_superadmin before update or delete on public.perfiles
  for each row execute function public.proteger_superadmin();

-- 2) Solo el superadministrador autoriza ventas ----------------------------------------------
do $$
declare
  f text;
  d text;
  nuevo text;
begin
  foreach f in array array['public.autorizar_venta(text,uuid)', 'public.autorizar_ventas(text[],uuid)'] loop
    d := pg_get_functiondef(f::regprocedure);
    nuevo := replace(d,
      'if not public.es_admin() then raise exception ''GRANJA: Se requiere administrador'';',
      'if not public.es_superadmin() then raise exception ''GRANJA: Solo el superadministrador puede autorizar ventas'';');
    if nuevo = d and position('es_superadmin()' in d) = 0 then
      raise exception 'No se encontró la validación de administrador en %', f;
    end if;
    execute nuevo;
  end loop;
end $$;

-- 3) Auditoría de movimientos (solo lectura para el superadministrador) ---------------------
create table if not exists public.auditoria (
  id bigint generated always as identity primary key,
  fecha timestamptz not null default now(),
  usuario uuid,
  correo text,
  nombre text,
  accion text not null,
  tabla text not null,
  id_registro text,
  antes jsonb,
  despues jsonb
);
create index if not exists auditoria_fecha_idx on public.auditoria (fecha desc);
create index if not exists auditoria_usuario_idx on public.auditoria (usuario, fecha desc);
alter table public.auditoria enable row level security;
revoke all on public.auditoria from public, anon, authenticated;
grant select on public.auditoria to authenticated;
drop policy if exists auditoria_super on public.auditoria;
create policy auditoria_super on public.auditoria for select to authenticated using (public.es_superadmin());
-- Sin políticas de insert/update/delete: nadie la modifica; solo el disparador (security definer) escribe.

create or replace function public.auditar() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  j_antes jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  j_despues jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  base jsonb := coalesce(j_despues, j_antes);
  uid uuid := auth.uid();
  ids text;
begin
  if tg_op = 'UPDATE' and j_antes = j_despues then return null; end if;
  select string_agg(base ->> trim(x), ' / ') into ids from unnest(string_to_array(tg_argv[0], ',')) x;
  insert into public.auditoria (usuario, correo, nombre, accion, tabla, id_registro, antes, despues)
  values (
    uid,
    (select email from auth.users where id = uid),
    (select nombre from public.perfiles where id = uid),
    case tg_op when 'INSERT' then 'Creó' when 'UPDATE' then 'Modificó' else 'Borró' end,
    tg_table_name, ids, j_antes, j_despues
  );
  return null;
end $$;
revoke all on function public.auditar() from public, anon, authenticated;

do $$
declare
  t record;
begin
  for t in select * from (values
    ('lotes','id_lote'), ('registro_diario','id_registro'), ('bajas','id_baja'), ('control_peso','id_control'),
    ('pesaje_individual','id_registro'), ('ventas','id_venta'), ('pagos_venta','id_pago'),
    ('compras_alimento','id_compra'), ('entregas_alimento','id_entrega'), ('gastos_lote','id_gasto'),
    ('gastos_compartidos','id_gasto_compartido'), ('sanidad','id'), ('ingresos_lote','id_ingreso'),
    ('capital_movimientos','id'), ('cierres_lote','id'), ('parametros','nombre'),
    ('tabla_referencia','genetica,edad_dias'), ('perfiles','id')
  ) as v(tabla, pk) loop
    execute format('drop trigger if exists %I on public.%I', 'auditar_' || t.tabla, t.tabla);
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.auditar(%L)',
      'auditar_' || t.tabla, t.tabla, t.pk);
  end loop;
end $$;

-- 4) Actividad de usuarios (pantallas vistas) ------------------------------------------------
create table if not exists public.actividad (
  id bigint generated always as identity primary key,
  fecha timestamptz not null default now(),
  usuario uuid not null,
  ruta text not null
);
create index if not exists actividad_usuario_idx on public.actividad (usuario, fecha desc);
alter table public.actividad enable row level security;
revoke all on public.actividad from public, anon, authenticated;
grant select on public.actividad to authenticated;
drop policy if exists actividad_super on public.actividad;
create policy actividad_super on public.actividad for select to authenticated using (public.es_superadmin());

-- Registra una pantalla vista: como máximo una vez cada 5 minutos por usuario y ruta.
-- De vez en cuando borra la actividad de más de 120 días para no llenar la base.
create or replace function public.registrar_actividad(p_ruta text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_ruta text := left(coalesce(p_ruta, ''), 200);
begin
  if auth.uid() is null or not public.usuario_activo() or v_ruta = '' then return; end if;
  if exists (select 1 from public.actividad a where a.usuario = auth.uid() and a.ruta = v_ruta and a.fecha > now() - interval '5 minutes') then
    return;
  end if;
  insert into public.actividad (usuario, ruta) values (auth.uid(), v_ruta);
  if random() < 0.02 then
    delete from public.actividad where fecha < now() - interval '120 days';
  end if;
end $$;
revoke all on function public.registrar_actividad(text) from public, anon;
grant execute on function public.registrar_actividad(text) to authenticated;

-- 5) Resumen de usuarios para el superadministrador ------------------------------------------
create or replace function public.usuarios_resumen()
returns table (
  id uuid, nombre text, correo text, rol text, activo boolean, eliminado boolean, es_super boolean,
  ultimo_ingreso timestamptz, ultimo_movimiento timestamptz, movimientos bigint, ultima_actividad timestamptz
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.es_superadmin() then
    raise exception 'GRANJA: Solo el superadministrador puede ver esta información';
  end if;
  return query
  select p.id, p.nombre, p.correo, p.rol, p.activo, p.eliminado, p.es_super,
         u.last_sign_in_at,
         (select max(a.fecha) from public.auditoria a where a.usuario = p.id),
         (select count(*) from public.auditoria a where a.usuario = p.id),
         (select max(x.fecha) from public.actividad x where x.usuario = p.id)
  from public.perfiles p
  left join auth.users u on u.id = p.id
  order by p.eliminado, p.nombre;
end $$;
revoke all on function public.usuarios_resumen() from public, anon;
grant execute on function public.usuarios_resumen() to authenticated;
