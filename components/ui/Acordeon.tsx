import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";

// Sección plegable: el formulario solo se abre al tocar su título, para que la pantalla no sea larga.
export function Acordeon({ titulo, detalle, abierto = false, children }: { titulo: string; detalle?: string; abierto?: boolean; children: ReactNode }) {
  return (
    <details className="acordeon group my-4 rounded-2xl border border-gray-200 bg-white shadow-sm" open={abierto}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block text-base font-semibold text-gray-900">{titulo}</span>
          {detalle && <span className="block text-sm text-gray-600">{detalle}</span>}
        </span>
        <ChevronDown size={20} aria-hidden="true" className="shrink-0 text-emerald-700 transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-gray-100 p-4">{children}</div>
    </details>
  );
}
