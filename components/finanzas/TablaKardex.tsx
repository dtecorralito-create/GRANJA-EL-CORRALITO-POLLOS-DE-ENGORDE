"use client";

import { useMemo, useState } from "react";
import type { MovimientoCaja } from "@/lib/db/tipos-finanzas";
import { construirKardex, csvKardex, resumirKardex } from "@/lib/finanzas-calculos";

const usd = (n: number) => new Intl.NumberFormat("es-SV", { style: "currency", currency: "USD" }).format(n);

export function TablaKardex({ movimientos, lotes }: { movimientos: MovimientoCaja[]; lotes: { id_lote: string }[] }) {
  const [lote, setLote] = useState("todos");
  const [tipo, setTipo] = useState("todos");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const filas = useMemo(() => construirKardex(movimientos.filter((m) =>
    (lote === "todos" || m.id_lote === lote) && (tipo === "todos" || m.categoria === tipo) &&
    (!desde || m.fecha >= desde) && (!hasta || m.fecha <= hasta))), [movimientos, lote, tipo, desde, hasta]);
  const resumen = resumirKardex(filas);
  const categorias = [...new Set(movimientos.map((m) => m.categoria))].sort();
  function descargar() {
    const url = URL.createObjectURL(new Blob([csvKardex(filas)], { type: "text/csv;charset=utf-8" }));
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = "kardex.csv";
    enlace.click();
    URL.revokeObjectURL(url);
  }
  return <>
    <section className="tarjeta grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Filtros del Kárdex">
      <label className="campo"><span>Lote</span><select value={lote} onChange={(e) => setLote(e.target.value)}><option value="todos">Todos los lotes</option>{lotes.map((l) => <option key={l.id_lote}>{l.id_lote}</option>)}</select></label>
      <label className="campo"><span>Tipo</span><select value={tipo} onChange={(e) => setTipo(e.target.value)}><option value="todos">Todos los tipos</option>{categorias.map((c) => <option key={c}>{c}</option>)}</select></label>
      <label className="campo"><span>Desde</span><input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} /></label>
      <label className="campo"><span>Hasta</span><input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} /></label>
    </section>
    <section className="rejilla-tarjetas">
      <article className="tarjeta"><span>Entradas</span><strong className="block tabular-nums">{usd(resumen.entradas)}</strong></article>
      <article className="tarjeta"><span>Salidas</span><strong className="block tabular-nums">{usd(resumen.salidas)}</strong></article>
      <article className="tarjeta"><span>Saldo acumulado</span><strong className="block tabular-nums">{usd(resumen.saldo)}</strong></article>
    </section>
    <button className="boton boton-secundario min-h-12" type="button" onClick={descargar}>Exportar CSV</button>
    <div className="tarjeta overflow-x-auto"><table className="tabla-movil w-full min-w-[680px] text-left text-sm"><thead><tr><th>Fecha</th><th>Lote</th><th>Concepto</th><th>Entrada</th><th>Salida</th><th>Saldo</th></tr></thead><tbody>
      {filas.map((f, i) => <tr key={`${f.fecha}-${i}`} className="border-t border-slate-200"><td className="p-3 tabular-nums" data-l="Fecha">{new Date(`${f.fecha}T12:00:00`).toLocaleDateString("es-SV")}</td><td className="p-3" data-l="Lote">{f.id_lote ?? "Granja"}</td><td className="p-3" data-l="Concepto">{f.concepto}<small className="block text-slate-500">{f.categoria}</small></td><td className="p-3 tabular-nums" data-l="Entrada">{f.tipo === "Ingreso" ? usd(f.monto) : "—"}</td><td className="p-3 tabular-nums" data-l="Salida">{f.tipo === "Egreso" ? usd(f.monto) : "—"}</td><td className="p-3 font-semibold tabular-nums" data-l="Saldo">{usd(f.saldo)}</td></tr>)}
      {!filas.length && <tr><td colSpan={6} className="p-6 text-center text-slate-500">Sin movimientos para estos filtros.</td></tr>}
    </tbody></table></div>
  </>;
}
