"use client";

import { useState } from "react";
import { crearPdfTabular, formatearValorPdf } from "@/lib/pdf-tablas";

type FilaComparacion = { id: string; estado: string; aves: number; vivas: number; bajas: number; ventas: number; mortalidadPct: number; viabilidadPct: number; peso: number | null; ica: number | null; alimento: number };

export function ExportarComparacion({ filas, admin }: { filas: FilaComparacion[]; admin: boolean }) {
  const [error, setError] = useState("");
  function descargarPdf() {
    try {
      const columnas = ["Lote", "Estado", "Aves iniciales", "Aves vivas", "Vendidas", "Mortalidad %", "Viabilidad %", "Peso promedio lb", "ICA", ...(admin ? ["Alimento lb"] : [])];
      const { tabla, finalizar } = crearPdfTabular({ titulo: "Comparación de lotes", lote: "Varios lotes", filtros: "Lotes activos y cerrados" });
      const cuerpo = filas.map((fila) => [fila.id, fila.estado, String(fila.aves), String(fila.vivas), String(fila.ventas), formatearValorPdf("Mortalidad %", fila.mortalidadPct), formatearValorPdf("Viabilidad %", fila.viabilidadPct), formatearValorPdf("Peso promedio lb", fila.peso), formatearValorPdf("ICA", fila.ica), ...(admin ? [formatearValorPdf("Alimento lb", fila.alimento)] : [])]);
      tabla(columnas, cuerpo, { styles: { fontSize: 7 }, columnStyles: Object.fromEntries(columnas.map((columna, i) => [i, { halign: i < 2 ? "left" : "right" }])) });
      finalizar().save("comparacion-lotes.pdf");
      setError("");
    } catch { setError("No se pudo generar el PDF. Intenta de nuevo."); }
  }
  return <div className="flex flex-wrap gap-2"><button type="button" onClick={descargarPdf} disabled={!filas.length} className="min-h-12 rounded-lg border border-slate-300 bg-white px-4 font-semibold text-slate-800 disabled:opacity-50">Descargar comparación en PDF</button>{error ? <p role="alert" className="text-sm text-rose-700">{error}</p> : null}</div>;
}
