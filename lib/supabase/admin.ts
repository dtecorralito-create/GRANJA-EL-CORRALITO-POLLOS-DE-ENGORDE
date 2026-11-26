import "server-only";
import { createClient } from "@supabase/supabase-js";

// SOLO SERVIDOR; solo para administrar usuarios
if (typeof window !== "undefined")
  throw new Error("El cliente admin no puede usarse en el navegador.");
export function crearClienteAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
