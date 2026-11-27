"use client";

import { useState } from "react";
import jsPDF from "jspdf";
import { agruparYSubtotalizar, crearCsvRegistros, type RegistroExportable } from "@/lib/registros-export-logica";

export function ExportarRegistros({ registros, filtro, admin }: { registros: RegistroExportable[]; filtro: string; admin: boolean }) {
  const [error, setError] = useState("");
  function excel() {
    const csv = crearCsvRegistros(registros, admin);
    descargar(new Blob([csv], { type: "text/csv;charset=utf-8" }), "registros.csv");
  }
  function pdf() {
    try {
      const doc = new jsPDF({ format: "a4", unit: "mm" });
      const subtotales = agruparYSubtotalizar(registros, admin);
      const porCategoria = new Map(subtotales.map((s) => [s.tipo, registros.filter((r) => r.tipo === s.tipo)]));
      let pagina = 0;
      const encabezado = (identificadorLote = "Todos los lotes") => {
        if (pagina++) doc.addPage();
        doc.setFontSize(15); doc.text("Granja El Corralito – Registros", 14, 15);
        doc.setFontSize(9); doc.text(`Filtros aplicados: ${filtro || "Todos los registros"}`, 14, 22);
        doc.text(`IDENTIFICADOR DEL LOTE: ${identificadorLote}`, 14, 27);
        doc.text(`Generado: ${new Date().toLocaleString("es-SV", { timeZone: "America/Guayaquil" })}`, 14, 32);
        return 39;
      };
      let y = encabezado();
      for (const subtotal of subtotales) {
        const filas = porCategoria.get(subtotal.tipo) ?? [];
        const porLote = new Map<string, RegistroExportable[]>();
        filas.forEach((r) => porLote.set(r.lote, [...(porLote.get(r.lote) ?? []), r]));
        for (const [lote, registrosLote] of porLote) {
          if (y > 250) y = encabezado(lote);
          doc.setFontSize(12); doc.text(`${subtotal.tipo} · Lote ${lote}`, 14, y); y += 6;
          doc.setFontSize(8);
          doc.setFont("helvetica", "bold"); doc.text("Fecha | Autor | Detalle | Aves | lb | USD", 14, y); doc.setFont("helvetica", "normal"); y += 4;
          for (const registro of registrosLote) {
            const datos = registro.datos;
            const linea = `${registro.fecha} | ${registro.autor} | ${registro.resumen} | ${datos.aves ?? ""} | ${datos.lb ?? ""} | ${admin ? datos.usd ?? "" : ""}`;
            const partes = doc.splitTextToSize(linea, 180);
            if (y + partes.length * 4 > 272) y = encabezado(lote);
            doc.text(partes, 14, y); y += partes.length * 4;
          }
          const parciales = agruparYSubtotalizar(registrosLote, admin)[0];
          const total = [`${parciales.registros} registros`, parciales.aves ? `${parciales.aves} aves` : "", parciales.lb ? `${parciales.lb.toFixed(2)} lb` : "", admin && parciales.usd ? `$${parciales.usd.toFixed(2)}` : "", parciales.promedioLb != null ? `Promedio ${parciales.promedioLb.toFixed(2)} lb` : ""].filter(Boolean).join(" · ");
          doc.setFont("helvetica", "bold"); doc.text(`Subtotal ${subtotal.tipo}: ${total}`, 14, y); doc.setFont("helvetica", "normal"); y += 8;
        }
      }
      const general = agruparYSubtotalizar(registros, admin).reduce((acum, fila) => ({ registros: acum.registros + fila.registros, aves: acum.aves + fila.aves, lb: acum.lb + fila.lb, usd: acum.usd + fila.usd }), { registros: 0, aves: 0, lb: 0, usd: 0 });
      if (y > 265) y = encabezado();
      doc.setFont("helvetica", "bold");
      doc.text(`TOTAL GENERAL: ${general.registros} registros · ${general.aves} aves · ${general.lb.toFixed(2)} lb${admin ? ` · $${general.usd.toFixed(2)}` : ""}`, 14, y);
      doc.setFont("helvetica", "normal");
      const paginas = doc.getNumberOfPages();
      for (let i = 1; i <= paginas; i++) { doc.setPage(i); doc.setFontSize(8); doc.text(`Página ${i} de ${paginas}`, 196, 286, { align: "right" }); }
      doc.save("registros.pdf"); setError("");
    } catch { setError("No se pudo generar el PDF. Intenta de nuevo."); }
  }
  return <div className="flex flex-col gap-2 sm:flex-row">
    <button type="button" onClick={excel} disabled={!registros.length} className="h-12 rounded-md border bg-background px-4 font-medium disabled:opacity-50">Exportar Excel</button>
    <button type="button" onClick={pdf} disabled={!registros.length} className="h-12 rounded-md border bg-background px-4 font-medium disabled:opacity-50">Exportar PDF</button>
    {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
  </div>;
}

function descargar(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob); const enlace = document.createElement("a");
  enlace.href = url; enlace.download = nombre; enlace.click(); URL.revokeObjectURL(url);
}
