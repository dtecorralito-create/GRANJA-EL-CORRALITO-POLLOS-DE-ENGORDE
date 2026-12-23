"use client";

import { Plus } from "lucide-react";

export const EVENTO_REGISTRAR = "corralito:registrar";

// Abre la hoja Registrar del menú con este lote ya marcado.
export function BotonRegistrar({ lote }: { lote: string }) {
  return <button type="button" className="boton flex-1 gap-2" aria-label={`Registrar en ${lote}`} onClick={() => window.dispatchEvent(new CustomEvent(EVENTO_REGISTRAR, { detail: lote }))}><Plus size={20} aria-hidden="true" />Registrar</button>;
}
