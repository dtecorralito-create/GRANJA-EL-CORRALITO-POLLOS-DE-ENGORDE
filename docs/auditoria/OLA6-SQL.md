# Ola 6 — ejecución SQL

- Proyecto: `lyscfnnowvzvvlmscqug`.
- Vía: conector Supabase MCP; la inspección y `apply_migration` devolvieron `MCP error -32600: You do not have permission to perform this action`.
- `supabase` CLI y `psql`: no disponibles en PATH.
- Variables `SUPABASE_DB_URL` / `DATABASE_URL`: ausentes del entorno y de `.env.local` (solo se comprobó su presencia, sin leer valores secretos).
- Archivos aplicados: ninguno. La ejecución se detuvo en `supabase/migrations/0003_operacion_diaria.sql` por falta de permiso del conector.
- `0004_alimento.sql`, `0005_ventas.sql` y `0003_parametros_curva.sql`: no ejecutados.
- Verificaciones de tablas, funciones, políticas RLS, conteos y privilegios `anon`: no disponibles por el mismo rechazo del conector.
- No se ejecutó SQL mediante otra vía ni se modificaron tablas/datos.
