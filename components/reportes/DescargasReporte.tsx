"use client";

import { useState } from "react";
import { jsPDF } from "jspdf";
import type { Reporte } from "@/lib/db/tipos-reportes";
import { csvReporte } from "@/lib/reportes-calculos";

export function DescargasReporte({ reporte, lote }: { reporte: Reporte; lote: string }) {
  const [error, setError] = useState("");
  function descargarPdf() {
    try {
      const pdf = new jsPDF({ orientation: "landscape", format: "a4" });
      pdf.setFillColor(22, 50, 66);
      pdf.rect(0, 0, 297, 30, "F");
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(17);
      pdf.text("Granja El Corralito", 14, 13);
      pdf.setFontSize(11);
      pdf.text(`${reporte.titulo} · Lote ${lote}`, 14, 22);
      pdf.setTextColor(25, 35, 45);
      const anchos = (277 - reporte.columnas.length * 4) / reporte.columnas.length;
      let y = 39;
      const dibujar = (fila: string[]) => {
        let alto = 8;
        const textos = fila.map((texto) => pdf.splitTextToSize(texto, anchos - 3));
        alto = Math.max(alto, ...textos.map((x) => x.length * 5 + 3));
        if (y + alto > 195) { pdf.addPage(); y = 15; }
        fila.forEach((_, i) => {
          const x = 10 + i * (anchos + 4);
          pdf.setDrawColor(205, 215, 220);
          pdf.rect(x, y, anchos, alto);
          pdf.text(textos[i], x + 1.5, y + 5);
        });
        y += alto;
      };
      dibujar(reporte.columnas);
      reporte.filas.forEach((fila) => dibujar(reporte.columnas.map((columna) => String(fila[columna] ?? "—"))));
      pdf.save(`${reporte.titulo.toLowerCase().replaceAll(" ", "-")}-${lote}.pdf`);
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
  return <div className="flex flex-col gap-2 sm:flex-row"><button onClick={descargarPdf} className="min-h-12 rounded-lg bg-teal-800 px-4 font-semibold text-white">Descargar PDF</button><button onClick={descargarCsv} className="min-h-12 rounded-lg border border-slate-300 bg-white px-4 font-semibold text-slate-800">Descargar Excel (CSV)</button>{error && <p role="alert" className="text-sm text-rose-700">{error}</p>}</div>;
}
