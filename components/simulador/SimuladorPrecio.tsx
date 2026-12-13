"use client";

import { useMemo, useState } from "react";
import { simularPrecio } from "@/lib/simulador-precio";

export type LoteSimulador = { id: string; galpon: string; dia: number; vivas: number; pesoLb: number; fuentePeso: string; invertido: number; costoLbVivo: number };

const usd = (v: number) => `$${v.toFixed(2)}`;
const ESTILO = {
  pierde: "border-red-200 bg-red-50 text-red-900",
  poco: "border-amber-200 bg-amber-50 text-amber-900",
  bueno: "border-emerald-200 bg-emerald-50 text-emerald-900",
  "sin-datos": "border-gray-200 bg-gray-50 text-gray-800",
} as const;

export function SimuladorPrecio({ lotes, loteInicial, precioInicial, rendimientoPct, margenObjetivoPct }: { lotes: LoteSimulador[]; loteInicial?: string; precioInicial: number; rendimientoPct: number; margenObjetivoPct: number }) {
  const [idLote, setIdLote] = useState(lotes.find((l) => l.id === loteInicial)?.id ?? lotes[0].id);
  const lote = lotes.find((l) => l.id === idLote)!;
  const [precio, setPrecio] = useState(precioInicial ? String(precioInicial) : "");
  const [pollos, setPollos] = useState("");
  const [peso, setPeso] = useState("");
  const [rend, setRend] = useState(String(rendimientoPct));
  const pesoUsado = peso === "" ? lote.pesoLb : Number(peso);
  const r = useMemo(() => simularPrecio({ precioLb: Number(precio) || 0, pollos: Number(pollos) || 0, pesoVivoLb: pesoUsado || 0, costoLbVivo: lote.costoLbVivo, rendimientoPct: Number(rend) || 100, margenObjetivoPct }), [precio, pollos, pesoUsado, lote.costoLbVivo, rend, margenObjetivoPct]);
  const campo = "min-h-12 w-full rounded-xl border border-gray-300 bg-white px-3 text-base tabular-nums";

  return (
    <div className="space-y-4">
      <section className="tarjeta grid gap-3 p-4 sm:grid-cols-2">
        <label className="grid gap-1 font-medium text-gray-900 sm:col-span-2">Lote
          <select value={idLote} onChange={(e) => { setIdLote(e.target.value); setPeso(""); }} className={campo}>
            {lotes.map((l) => <option key={l.id} value={l.id}>{l.id}{l.galpon ? ` · ${l.galpon}` : ""} · día {l.dia} · {l.vivas} aves</option>)}
          </select>
        </label>
        <label className="grid gap-1 font-medium text-gray-900">Precio de venta por libra (USD)
          <input type="number" inputMode="decimal" min="0" step="0.01" value={precio} onChange={(e) => setPrecio(e.target.value)} className={campo} />
        </label>
        <label className="grid gap-1 font-medium text-gray-900">Pollos a vender
          <input type="number" inputMode="numeric" min="1" step="1" value={pollos} onChange={(e) => setPollos(e.target.value)} placeholder={`Hasta ${lote.vivas}`} className={campo} />
        </label>
        {Number(pollos) > lote.vivas && <p role="alert" className="text-sm font-semibold text-red-700 sm:col-span-2">El lote solo tiene {lote.vivas} aves vivas.</p>}
      </section>

      <section className="tarjeta grid gap-3 p-4 sm:grid-cols-3">
        <div className="rounded-xl bg-gray-50 p-3"><p className="text-sm text-gray-700">Peso promedio por pollo</p><p className="text-2xl font-bold tabular-nums text-gray-900">{pesoUsado.toFixed(2)} lb</p><p className="text-xs text-gray-600">{Math.round(pesoUsado * 453.59237)} g · {peso === "" ? lote.fuentePeso : "peso escrito por ti"}</p></div>
        <div className="rounded-xl bg-gray-50 p-3"><p className="text-sm text-gray-700">Costo por libra viva hoy</p><p className="text-2xl font-bold tabular-nums text-gray-900">{lote.costoLbVivo ? `$${lote.costoLbVivo.toFixed(3)}` : "—"}</p><p className="text-xs text-gray-600">Invertido {usd(lote.invertido)} ÷ {(lote.vivas * lote.pesoLb).toFixed(0)} lb en pie</p></div>
        <div className="rounded-xl bg-gray-50 p-3"><p className="text-sm text-gray-700">Libras</p><p className="text-2xl font-bold tabular-nums text-gray-900">{r.lbVivas.toFixed(2)} lb</p><p className="text-xs text-gray-600">vivas · {r.lbCliente.toFixed(2)} lb en la báscula del cliente</p></div>
        <details className="sm:col-span-3"><summary className="cursor-pointer text-sm font-semibold text-emerald-800">Ajustar peso o merma</summary>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium text-gray-900">Peso promedio (lb), si lo sabes<input type="number" inputMode="decimal" min="0" step="0.01" value={peso} onChange={(e) => setPeso(e.target.value)} placeholder={lote.pesoLb.toFixed(2)} className={campo} /></label>
            <label className="grid gap-1 text-sm font-medium text-gray-900">Rendimiento a la báscula del cliente (%)<input type="number" inputMode="decimal" min="1" max="150" step="0.1" value={rend} onChange={(e) => setRend(e.target.value)} className={campo} /><span className="text-xs font-normal text-gray-600">100 % = sin merma. Tu parámetro actual: {rendimientoPct}%.</span></label>
          </div>
        </details>
      </section>

      <section aria-live="polite" className={`rounded-2xl border p-4 ${ESTILO[r.nivel]}`}>
        <p className="text-lg font-bold">{r.nivel === "pierde" ? "Pierdes con este precio" : r.nivel === "poco" ? "Ganas, pero poco" : r.nivel === "bueno" ? "Buen precio" : "Faltan datos"}</p>
        <p className="mt-1">{r.mensaje}</p>
        {r.nivel !== "sin-datos" && <div className="mt-3 grid grid-cols-2 gap-2 text-sm tabular-nums sm:grid-cols-4">
          <p>Cobras<br /><strong className="text-base">{usd(r.ingreso)}</strong></p>
          <p>Te cuesta<br /><strong className="text-base">{usd(r.costo)}</strong></p>
          <p>Ganancia<br /><strong className="text-base">{usd(r.ganancia)}</strong></p>
          <p>Por pollo<br /><strong className="text-base">{usd(r.gananciaPorPollo)}</strong></p>
          <p>No pierdes desde<br /><strong className="text-base">{usd(r.precioEquilibrio)}/lb</strong></p>
          <p>Recomendado ({margenObjetivoPct}%)<br /><strong className="text-base">{usd(r.precioRecomendado)}/lb</strong></p>
          <p>Margen<br /><strong className="text-base">{r.margenPct.toFixed(1)}%</strong></p>
        </div>}
      </section>
      <p className="text-xs text-gray-600">El costo incluye pollitos, alimento entregado, gastos (con su parte de los compartidos y pérdidas) y sanidad registrados hasta hoy. No incluye el alimento que falta hasta el sacrificio.</p>
    </div>
  );
}
