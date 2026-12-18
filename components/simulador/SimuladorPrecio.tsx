"use client";

import { useMemo, useState } from "react";
import { simularPrecio } from "@/lib/simulador-precio";

export type LoteSimulador = { id: string; galpon: string; dia: number; vivas: number; pesoLb: number; fuentePeso: string; invertido: number; costoLbVivo: number; lbVendidas?: number; desglose: { categoria: string; monto: number }[] };

const usd = (v: number) => `$${v.toFixed(2)}`;
const ESTILO = {
  pierde: "border-red-300 bg-red-50 text-red-900",
  poco: "border-amber-300 bg-amber-50 text-amber-900",
  bueno: "border-emerald-300 bg-emerald-50 text-emerald-900",
  "muy-bueno": "border-emerald-400 bg-emerald-50 text-emerald-900",
  excelente: "border-emerald-500 bg-emerald-100 text-emerald-950",
  "sin-datos": "border-gray-200 bg-gray-50 text-gray-800",
} as const;

export function SimuladorPrecio({ lotes, loteInicial, precioInicial, rendimientoPct }: { lotes: LoteSimulador[]; loteInicial?: string; precioInicial: number; rendimientoPct: number }) {
  const [idLote, setIdLote] = useState(lotes.find((l) => l.id === loteInicial)?.id ?? lotes[0].id);
  const lote = lotes.find((l) => l.id === idLote)!;
  const [precio, setPrecio] = useState(precioInicial ? String(precioInicial) : "");
  const [pollos, setPollos] = useState("");
  const [peso, setPeso] = useState("");
  // Pollo vivo: el cliente pesa el pollo vivo (sin merma). Procesado: aplica el rendimiento (merma).
  const [tipo, setTipo] = useState<"Vivo" | "Procesado">("Vivo");
  const [rend, setRend] = useState(String(rendimientoPct && rendimientoPct < 100 ? rendimientoPct : 77));
  const rendUsado = tipo === "Vivo" ? 100 : Number(rend) || 100;
  const pesoUsado = peso === "" ? lote.pesoLb : Number(peso);
  const r = useMemo(() => simularPrecio({ precioLb: Number(precio) || 0, pollos: Number(pollos) || 0, pesoVivoLb: pesoUsado || 0, costoLbVivo: lote.costoLbVivo, rendimientoPct: rendUsado }), [precio, pollos, pesoUsado, lote.costoLbVivo, rendUsado]);
  const campo = "min-h-12 w-full rounded-xl border border-gray-300 bg-white px-3 text-base tabular-nums";
  const lbPie = lote.vivas * lote.pesoLb;

  return (
    <div className="space-y-4">
      <section className="tarjeta grid gap-3 p-4 sm:grid-cols-2">
        <label className="grid gap-1 font-medium text-gray-900 sm:col-span-2">Lote
          <select value={idLote} onChange={(e) => { setIdLote(e.target.value); setPeso(""); }} className={campo}>
            {lotes.map((l) => <option key={l.id} value={l.id}>{l.id}{l.galpon ? ` · ${l.galpon}` : ""} · día {l.dia} · {l.vivas} aves</option>)}
          </select>
        </label>
        <fieldset className="sm:col-span-2"><legend className="font-medium text-gray-900">¿Cómo vendes?</legend><div className="mt-1 flex flex-wrap gap-2">{(["Vivo", "Procesado"] as const).map((t) => <label key={t} className={`cursor-pointer rounded-full border px-4 py-2 ${tipo === t ? "border-emerald-600 bg-emerald-50 font-semibold" : "border-gray-300"}`}><input type="radio" className="sr-only" checked={tipo === t} onChange={() => setTipo(t)} />{t === "Vivo" ? "🐔 Pollo vivo" : `🔪 Procesado (${Number(rend) || 100} % llega al cliente)`}</label>)}</div></fieldset>
        <label className="grid gap-1 font-medium text-gray-900">Precio de venta por libra (USD)
          <input type="number" inputMode="decimal" min="0" step="0.01" value={precio} onChange={(e) => setPrecio(e.target.value)} className={campo} />
        </label>
        <label className="grid gap-1 font-medium text-gray-900">Pollos a vender
          <input type="number" inputMode="numeric" min="1" step="1" value={pollos} onChange={(e) => setPollos(e.target.value)} placeholder={`Hasta ${lote.vivas}`} className={campo} />
        </label>
        {Number(pollos) > lote.vivas && <p role="alert" className="text-sm font-semibold text-red-700 sm:col-span-2">El lote solo tiene {lote.vivas} aves vivas.</p>}
      </section>

      <section aria-live="polite" className={`rounded-2xl border-2 p-4 ${ESTILO[r.nivel]}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xl font-bold">{r.titulo}</p>
          {r.conviene && <span className="rounded-full bg-white/80 px-3 py-1 text-sm font-bold">{r.conviene}</span>}
        </div>
        <ul className="mt-2 list-disc space-y-1 pl-5">{r.analisis.map((a) => <li key={a}>{a}</li>)}</ul>
        {r.nivel !== "sin-datos" && <div className="mt-3 grid grid-cols-2 gap-2 text-sm tabular-nums sm:grid-cols-4">
          <p>Cobras<br /><strong className="text-base">{usd(r.ingreso)}</strong></p>
          <p>Te cuesta<br /><strong className="text-base">{usd(r.costo)}</strong></p>
          <p>Ganancia<br /><strong className="text-base">{usd(r.ganancia)}</strong></p>
          <p>Margen<br /><strong className="text-base">{r.margenPct.toFixed(1)} %</strong></p>
        </div>}
      </section>

      <section className="tarjeta p-4">
        <h2 className="font-semibold text-gray-900">Precios de referencia por libra</h2>
        <p className="text-sm text-gray-700">Con el costo de hoy y la merma. Tu precio: <strong>{precio ? `${usd(Number(precio))}/lb` : "—"}</strong></p>
        <div className="mt-2 max-w-full overflow-x-auto">
          <table className="w-full min-w-max text-sm tabular-nums">
            <thead><tr className="text-left text-gray-700"><th className="border-b p-2">Ganancia</th><th className="border-b p-2 text-right">Precio por lb</th><th className="border-b p-2 text-right">Ganarías {pollos ? `(${pollos} pollos)` : ""}</th><th className="border-b p-2">Tu precio</th></tr></thead>
            <tbody>
              <tr className="text-red-800"><td className="border-b p-2">0 % (no pierdes)</td><td className="border-b p-2 text-right font-semibold">{usd(r.precioEquilibrio)}</td><td className="border-b p-2 text-right">$0.00</td><td className="border-b p-2">{Number(precio) >= r.precioEquilibrio && Number(precio) > 0 ? "✓ lo cubre" : "✗ debajo"}</td></tr>
              {r.referencias.map((x) => <tr key={x.margen}><td className="border-b p-2">{x.margen} %{x.margen === 20 ? " (mínimo sano)" : ""}</td><td className="border-b p-2 text-right font-semibold">{usd(x.precio)}</td><td className="border-b p-2 text-right">{pollos ? usd(x.ganancia) : "—"}</td><td className="border-b p-2">{x.cumple ? "✓ lo alcanza" : "✗ no llega"}</td></tr>)}
            </tbody>
          </table>
        </div>
      </section>

      <section className="tarjeta grid gap-3 p-4 sm:grid-cols-3">
        <div className="rounded-xl bg-gray-50 p-3"><p className="text-sm text-gray-700">Peso promedio por pollo</p><p className="text-2xl font-bold tabular-nums text-gray-900">{pesoUsado.toFixed(2)} lb</p><p className="text-xs text-gray-600">{Math.round(pesoUsado * 453.59237)} g · {peso === "" ? lote.fuentePeso : "peso escrito por ti"}</p></div>
        <div className="rounded-xl bg-gray-50 p-3"><p className="text-sm text-gray-700">Costo por libra viva hoy</p><p className="text-2xl font-bold tabular-nums text-gray-900">{lote.costoLbVivo ? `$${lote.costoLbVivo.toFixed(3)}` : "—"}</p><p className="text-xs text-gray-600">Invertido {usd(lote.invertido)} ÷ {(lbPie + (lote.lbVendidas ?? 0)).toFixed(0)} lb ({lbPie.toFixed(0)} en pie{lote.lbVendidas ? ` + ${lote.lbVendidas.toFixed(0)} ya vendidas` : ""})</p></div>
        <div className="rounded-xl bg-gray-50 p-3"><p className="text-sm text-gray-700">Libras</p><p className="text-2xl font-bold tabular-nums text-gray-900">{r.lbVivas.toFixed(2)} lb</p><p className="text-xs text-gray-600">vivas · {r.lbCliente.toFixed(2)} lb en la báscula del cliente</p></div>
        <details className="sm:col-span-3"><summary className="cursor-pointer text-sm font-semibold text-emerald-800">Ver todos los costos del lote ({usd(lote.invertido)})</summary>
          <table className="mt-2 w-full text-sm tabular-nums">
            <tbody>
              {lote.desglose.map((d) => <tr key={d.categoria}><td className="border-b p-2">{d.categoria}</td><td className="border-b p-2 text-right">{usd(d.monto)}</td><td className="border-b p-2 text-right text-gray-600">{lote.invertido ? ((d.monto / lote.invertido) * 100).toFixed(1) : "0.0"} %</td></tr>)}
              <tr className="font-bold"><td className="p-2">TOTAL</td><td className="p-2 text-right">{usd(lote.invertido)}</td><td className="p-2 text-right">100 %</td></tr>
            </tbody>
          </table>
          <p className="mt-1 text-xs text-gray-600">Incluye pollitos, alimento entregado, sanidad y todas las categorías de gastos del lote (propios y su parte de los compartidos: mano de obra, transporte, luz, gas, cama, pérdidas y otros).</p>
        </details>
        <details className="sm:col-span-3"><summary className="cursor-pointer text-sm font-semibold text-emerald-800">Ajustar peso o merma</summary>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium text-gray-900">Peso promedio (lb), si lo sabes<input type="number" inputMode="decimal" min="0" step="0.01" value={peso} onChange={(e) => setPeso(e.target.value)} placeholder={lote.pesoLb.toFixed(2)} className={campo} /></label>
            {tipo === "Procesado" ? <label className="grid gap-1 text-sm font-medium text-gray-900">Rendimiento del pollo procesado (%)<input type="number" inputMode="decimal" min="1" max="100" step="0.1" value={rend} onChange={(e) => setRend(e.target.value)} className={campo} /><span className="text-xs font-normal text-gray-600">Lo que queda después de la merma (77 % = pierde 23 %). Tu último rendimiento real: {rendimientoPct} %.</span></label> : <p className="text-sm text-gray-600">Pollo vivo: el cliente paga el peso vivo, no hay merma.</p>}
          </div>
        </details>
      </section>
      <p className="text-xs text-gray-600">El costo es todo lo registrado hasta hoy. No incluye el alimento que falta hasta el sacrificio: si vendes más adelante, el costo por libra cambiará.</p>
    </div>
  );
}
