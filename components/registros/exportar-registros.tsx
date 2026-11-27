"use client";

import { useState } from "react";
import { agruparYSubtotalizar, crearCsvRegistros, type RegistroExportable } from "@/lib/registros-export-logica";
import { crearPdfTabular, formatearValorPdf } from "@/lib/pdf-tablas";

export function ExportarRegistros({ registros, filtro, admin }: { registros: RegistroExportable[]; filtro: string; admin: boolean }) {
  const [error, setError] = useState("");
  function excel() {
    descargar(new Blob([crearCsvRegistros(registros, admin)], { type: "text/csv;charset=utf-8" }), "registros.csv");
  }
  function pdf() {
    try {
      const { pdf: documento, tabla, finalizar } = crearPdfTabular({ titulo: "Registros de la granja", lote: "Todos los lotes", filtros: filtro }, false);
      const subtotales = agruparYSubtotalizar(registros, admin);
      for (const subtotal of subtotales) {
        const filas = registros.filter((registro) => registro.tipo === subtotal.tipo);
        const cabeceras = ["Lote", "Fecha", "Autor", "Detalle", "Aves", "Libras", ...(admin ? ["USD"] : [])];
        const cuerpo = filas.map((registro) => [registro.lote, registro.fecha, registro.autor, registro.resumen, formatearValorPdf("aves", registro.datos.aves), formatearValorPdf("lb", registro.datos.lb), ...(admin ? [formatearValorPdf("usd", registro.datos.usd)] : [])]);
        cuerpo.push(["SUBTOTAL", `${subtotal.registros} registros`, "", subtotal.tipo, String(subtotal.aves), `${subtotal.lb.toFixed(2)} lb`, ...(admin ? [`$${subtotal.usd.toFixed(2)}`] : [])]);
        tabla(cabeceras, cuerpo, { bodyStyles: { overflow: "linebreak" }, didParseCell: (data) => { if (data.row.index === cuerpo.length - 1 && data.section === "body") data.cell.styles.fontStyle = "bold"; } });
      }
      const totales = subtotales.reduce((acum, fila) => ({ registros: acum.registros + fila.registros, aves: acum.aves + fila.aves, lb: acum.lb + fila.lb, usd: acum.usd + fila.usd }), { registros: 0, aves: 0, lb: 0, usd: 0 });
      tabla(["TOTAL GENERAL", "Registros", "Aves", "Libras", ...(admin ? ["USD"] : [])], [["TOTAL", String(totales.registros), String(totales.aves), `${totales.lb.toFixed(2)} lb`, ...(admin ? [`$${totales.usd.toFixed(2)}`] : [])]], { headStyles: { fillColor: [15, 80, 75] }, bodyStyles: { fontStyle: "bold" } });
      finalizar().save("registros.pdf");
      setError("");
    } catch { setError("No se pudo generar el PDF. Intenta de nuevo."); }
  }
  return <div className="flex flex-col gap-2 sm:flex-row">
    <button type="button" onClick={excel} disabled={!registros.length} className="h-12 rounded-md border bg-background px-4 font-medium disabled:opacity-50">Exportar Excel</button>
    <button type="button" onClick={pdf} disabled={!registros.length} className="h-12 rounded-md border bg-background px-4 font-medium disabled:opacity-50">Exportar PDF</button>
    {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
  </div>;
}

function descargar(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  URL.revokeObjectURL(url);
}
