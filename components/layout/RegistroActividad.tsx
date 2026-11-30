"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { clienteNavegador } from "@/lib/supabase/client";

// Registra la pantalla que abre el usuario, con los filtros que consulta (?lote=…&tipo=…).
// La base guarda como máximo una vez cada 5 minutos la misma pantalla con los mismos filtros.
// Va directo del navegador a Supabase: no usa funciones de Vercel.
function Registro() {
  const pathname = usePathname();
  const params = useSearchParams();
  const consulta = params?.toString() ?? "";
  useEffect(() => {
    if (!pathname) return;
    const ruta = consulta ? `${pathname}?${consulta}` : pathname;
    clienteNavegador().rpc("registrar_actividad", { p_ruta: ruta }).then(
      () => undefined,
      () => undefined,
    );
  }, [pathname, consulta]);
  return null;
}

export function RegistroActividad() {
  return <Suspense fallback={null}><Registro /></Suspense>;
}
