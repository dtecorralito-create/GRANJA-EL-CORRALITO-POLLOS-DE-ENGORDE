# Granja El Corralito

Aplicación web móvil para la operación de pollos de engorde. La Semana 1 incluye acceso, perfiles, cambio de contraseña, seguridad por RLS y PWA.

## Desarrollo local

1. Copia `.env.example` a `.env.local` y completa las tres variables desde Supabase → Project Settings → API.
2. Ejecuta `npm run dev` y abre http://localhost:3000.

## Base de datos y primer administrador

En Supabase abre SQL Editor y ejecuta `supabase/migrations/0001_usuarios.sql`. Crea primero el usuario en Authentication → Users; después ejecuta el `insert` comentado al final del SQL sustituyendo `CAMBIAR@correo` por su correo.

## Semana 2

Ejecutar `supabase/migrations/0002_lotes.sql` en el SQL Editor con rol postgres.

## Despliegue

El plan aprobado selecciona Cloudflare; requiere el adaptador de Next.js correspondiente antes de publicar. También puede importarse el repositorio en Vercel: agrega `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` en sus variables de entorno.

## Ping semanal

En Settings → Secrets and variables → Actions agrega `SUPABASE_URL` y `SUPABASE_ANON_KEY`. El workflow consulta una fila cada lunes a las 12:00 UTC.
