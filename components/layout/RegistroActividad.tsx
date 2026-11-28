"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { clienteNavegador } from "@/lib/supabase/client";

// Registra la pantalla que abre el usuario (la base guarda como máximo una vez cada 5 minutos
// por pantalla). Va directo del navegador a Supabase: no usa funciones de Vercel.
export function RegistroActividad() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname) return;
    clienteNavegador().rpc("registrar_actividad", { p_ruta: pathname }).then(
      () => undefined,
      () => undefined,
    );
  }, [pathname]);
  return null;
}
