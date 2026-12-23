"use client";

import { useState } from "react";
import type { Reporte } from "@/lib/db/tipos-reportes";
import { crearPdfTabular } from "@/lib/pdf-tablas";

// Un solo PDF con todas las secciones del resumen del lote (vertical, A4, tablas con bordes).
export function DescargarResumenCompleto({ secciones, lote, galpon, fechas }: { secciones: Reporte[]; lote: string; galpon?: string; fechas?: string }) {
  const [error, setError] = useState("");
  function descargar() {
    try {
      const { tabla, seccion, finalizar } = crearPdfTabular({ titulo: "Resumen del lote", lote, galpon, fechas, filtros: "Resumen completo" }, false);
      for (const s of secciones) {
        seccion(s.titulo, s.descripcion);
        if (!s.filas.length) {
          tabla(["Sin registros"], [["Aún no hay datos para esta sección."]]);
          continue;
        }
        const derecha = (c: string) => c !== "Indicador" && c !== "Motivo" && c !== "Tipo" && c !== "Categoría" && c !== "Componente" && c !== "Mejora";
        tabla(s.columnas, s.filas.map((f) => s.columnas.map((c) => (f[c] == null || f[c] === "" ? "—" : String(f[c])))), {
          columnStyles: Object.fromEntries(s.columnas.map((c, i) => [i, { halign: derecha(c) ? "right" : "left" }])),
          // La fila TOTAL en negrita.
          didParseCell: (d) => { if (d.section === "body" && (d.row.raw as string[])[0] === "TOTAL") d.cell.styles.fontStyle = "bold"; },
        });
      }
      finalizar().save(`resumen-completo-${lote}.pdf`);
      setError("");
    } catch {
      setError("No se pudo generar el PDF. Intenta de nuevo.");
    }
  }
  return (
    <div className="space-y-2">
      <button type="button" onClick={descargar} className="min-h-12 w-full rounded-full bg-primary px-5 font-semibold text-primary-foreground sm:w-auto">Descargar resumen completo (PDF)</button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
