"use client";

import { useState } from "react";
import type { Reporte } from "@/lib/db/tipos-reportes";
import { csvReporte } from "@/lib/reportes-calculos";
import { crearPdfTabular, formatearValorPdf } from "@/lib/pdf-tablas";

export function DescargasReporte({ reporte, lote, galpon, fechas, admin = true }: { reporte: Reporte; lote: string; galpon?: string; fechas?: string; admin?: boolean }) {
  const [error, setError] = useState("");
  function descargarPdf() {
    try {
      const { tabla, finalizar } = crearPdfTabular({ titulo: reporte.titulo, lote, galpon, fechas, filtros: "Todos los registros" });
      const columnas = admin ? reporte.columnas : reporte.columnas.filter((columna) => !/(usd|costo|precio|monto|ingreso|saldo|deuda)/i.test(columna));
      const filas = reporte.filas.map((fila) => columnas.map((columna) => formatearValorPdf(columna, fila[columna])));
      tabla(columnas, filas, { columnStyles: Object.fromEntries(columnas.map((columna, i) => [i, { halign: /usd|costo|precio|monto|ingreso|saldo|deuda|lb|peso|aves|%/i.test(columna) ? "right" : "left" }])) });
      finalizar().save(`${reporte.titulo.toLowerCase().replaceAll(" ", "-")}-${lote}.pdf`);
      setError("");
    } catch {
      setError("No se pudo generar el PDF. Intenta de nuevo.");
    }
  }
  function descargarCsv() {
    const blob = new Blob([csvReporte(reporte.columnas, reporte.filas)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = `${reporte.titulo.toLowerCase().replaceAll(" ", "-")}-${lote}.csv`;
    enlace.click();
    URL.revokeObjectURL(url);
  }
  return <div className="flex flex-col gap-2 sm:flex-row"><button onClick={descargarPdf} className="min-h-12 rounded-lg bg-primary px-4 font-semibold text-primary-foreground">Descargar PDF</button><button onClick={descargarCsv} className="min-h-12 rounded-lg border border-slate-300 bg-card px-4 font-semibold text-slate-800">Descargar Excel (CSV)</button>{error && <p role="alert" className="text-sm text-rose-700">{error}</p>}</div>;
}
