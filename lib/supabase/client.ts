import { createBrowserClient } from "@supabase/ssr";

// Cliente del navegador (clave pública + sesión del usuario). Solo para llamadas ligeras como
// registrar la actividad: van directo a Supabase y no consumen funciones de Vercel.
let cliente: ReturnType<typeof createBrowserClient> | null = null;

export function clienteNavegador() {
  cliente ??= createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  return cliente;
}
