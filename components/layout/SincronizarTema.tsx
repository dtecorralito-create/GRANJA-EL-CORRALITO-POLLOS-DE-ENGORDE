"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { clienteNavegador } from "@/lib/supabase/client";
import { cssTema, leerApariencia } from "@/lib/tema";

// Trae los colores publicados al cambiar de pantalla o volver a la app, como máximo una vez por minuto.
// Así los demás usuarios los ven sin cerrar la app. En /apariencia no actúa, para no pisar la vista previa.
export function SincronizarTema() {
  const pathname = usePathname();
  const ultima = useRef(0);
  useEffect(() => {
    let vigente = true;
    const revisar = async () => {
      if (pathname === "/apariencia" || document.visibilityState !== "visible" || Date.now() - ultima.current < 60000) return;
      ultima.current = Date.now();
      try {
        const { data, error } = await clienteNavegador().from("apariencia").select("fondo,principal").maybeSingle();
        const estilo = document.getElementById("tema-granja");
        if (error || !data || !estilo || !vigente) return;
        const css = cssTema(leerApariencia(data));
        if (estilo.textContent !== css) estilo.textContent = css;
      } catch { /* Sin conexión se conservan los colores actuales. */ }
    };
    void revisar();
    document.addEventListener("visibilitychange", revisar);
    return () => { vigente = false; document.removeEventListener("visibilitychange", revisar); };
  }, [pathname]);
  return null;
}
