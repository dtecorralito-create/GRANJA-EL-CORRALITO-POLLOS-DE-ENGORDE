"use client";

import { useMemo, useState } from "react";
import { calcularPlanAlimento, type FilaCurva } from "@/lib/herramientas-calculos";

type LoteOpcion = { id: string; genetica: string; aves: number; dia: number; diasObjetivo: number };

export function CalculadoraAlimento({ curva, lotes, bultoLb }: { curva: FilaCurva[]; lotes: LoteOpcion[]; bultoLb: number }) {
  const [loteId, setLoteId] = useState(lotes[0]?.id ?? "");
  const lote = lotes.find((item) => item.id === loteId);
  const [avesLibre, setAvesLibre] = useState("100");
  const [diasLibre, setDiasLibre] = useState("45");
  const [diaLibre, setDiaLibre] = useState("1");
  const aves = lote?.aves ?? (Number(avesLibre) || 0);
  const dia = lote?.dia ?? (Number(diaLibre) || 1);
  const maxDias = lote ? lote.diasObjetivo : Number(diasLibre) || 1;
  const dias = Math.max(0, maxDias - dia + 1);
  const plan = useMemo(() => calcularPlanAlimento(curva, lote?.genetica ?? (curva[0]?.genetica ?? ""), aves, dia, dias, bultoLb), [curva, lote, aves, dia, dias, bultoLb]);
  // Proyección de peso (curva de referencia): hoy y al día objetivo.
  const pesoHoy = plan.filas[0]?.pesoLb ?? 0;
  const pesoFinal = plan.filas.at(-1)?.pesoLb ?? 0;
  const biomasaFinal = pesoFinal * aves;
  const ganancia = (pesoFinal - pesoHoy) * aves;
  const icaProyectado = ganancia > 0 ? plan.totalLb / ganancia : 0;
  const numero = (valor: number, decimales = 1) => new Intl.NumberFormat("es-SV", { maximumFractionDigits: decimales }).format(valor);

  return <section className="space-y-5">
    <header><h1 className="text-2xl font-semibold text-slate-900">Calculadora de alimento</h1><p className="mt-1 text-slate-600">Estima el alimento diario y lo necesario hasta el sacrificio usando la curva de referencia.</p></header>
    <div className="tarjeta space-y-4 p-4 sm:p-6">
      <label className="block text-sm font-medium text-slate-800">Calcular para
        <select className="mt-1 min-h-12 w-full rounded-lg border border-slate-300 bg-card px-3 text-base" value={loteId} onChange={(e) => setLoteId(e.target.value)}>
          <option value="">Cálculo libre</option>{lotes.map((item) => <option key={item.id} value={item.id}>{item.id}</option>)}
        </select>
      </label>
      {!lote && <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-800">Aves<input className="mt-1 min-h-12 w-full rounded-lg border border-slate-300 px-3 text-base tabular-nums" inputMode="numeric" type="number" min="0" value={avesLibre} onChange={(e) => setAvesLibre(e.target.value)} /></label>
        <label className="text-sm font-medium text-slate-800">Edad actual (días)<input className="mt-1 min-h-12 w-full rounded-lg border border-slate-300 px-3 text-base tabular-nums" inputMode="numeric" type="number" min="1" value={diaLibre} onChange={(e) => setDiaLibre(e.target.value)} /></label>
        <label className="text-sm font-medium text-slate-800">Día objetivo de sacrificio<input className="mt-1 min-h-12 w-full rounded-lg border border-slate-300 px-3 text-base tabular-nums" inputMode="numeric" type="number" min={dia} value={diasLibre} onChange={(e) => setDiasLibre(e.target.value)} /></label>
      </div>}
      {lote && <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{numero(aves, 0)} aves vivas · día {dia} de {lote.diasObjetivo} · genética {lote.genetica}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <article className="rounded-xl bg-neutral-900 p-4 text-white"><p className="text-sm text-neutral-300">Consumo de hoy</p><p className="mt-1 text-2xl font-semibold tabular-nums">{numero(plan.gramosPorAveHoy)} g/ave/día</p><p className="mt-1 text-sm tabular-nums">{numero(plan.totalDiarioLb)} lb · {numero(plan.totalDiarioG)} g</p></article>
        <article className="rounded-xl border border-slate-200 bg-card p-4"><p className="text-sm text-slate-600">Hasta sacrificio</p><p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{numero(plan.totalLb)} lb</p><p className="mt-1 text-sm text-slate-600 tabular-nums">{numero(plan.totalG)} g · {numero(plan.bultos)} bultos de {numero(bultoLb, 0)} lb</p></article>
      </div>
      {pesoFinal > 0 && <div className="grid gap-3 sm:grid-cols-2">
        <article className="rounded-xl border border-emerald-200 bg-emerald-50 p-4"><p className="text-sm text-emerald-900">Peso por ave al día {dia + Math.max(0, dias - 1)}</p><p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-950">{numero(pesoFinal, 2)} lb</p><p className="mt-1 text-sm tabular-nums text-emerald-900">{numero(pesoFinal * 453.59237, 0)} g · hoy (día {dia}): {numero(pesoHoy, 2)} lb · {numero(pesoHoy * 453.59237, 0)} g</p></article>
        <article className="rounded-xl border border-emerald-200 bg-emerald-50 p-4"><p className="text-sm text-emerald-900">Peso total del lote al sacrificio</p><p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-950">{numero(biomasaFinal)} lb</p><p className="mt-1 text-sm tabular-nums text-emerald-900">{numero(biomasaFinal * 453.59237, 0)} g · {numero(aves, 0)} aves{icaProyectado > 0 ? ` · conversión esperada ${numero(icaProyectado, 2)} lb de alimento por lb ganada` : ""}</p></article>
      </div>}
      {pesoFinal > 0 && <p className="text-xs text-slate-500">Proyección con la curva de referencia de la genética; el peso real puede variar según manejo y uniformidad.</p>}
    </div>
    <div className="tarjeta p-4 sm:p-6"><h2 className="text-lg font-semibold">Consumo diario y peso esperado</h2><div className="mt-3 space-y-2 md:hidden">{plan.filas.map((fila) => <article className="rounded-lg border border-slate-200 p-3" key={fila.dia}><p className="font-medium text-slate-900">Día {fila.dia}</p><p className="mt-1 text-sm text-slate-600 tabular-nums">{numero(fila.gramosPorAve)} g/ave · {numero(fila.totalLb)} lb · {numero(fila.totalG)} g total</p><p className="text-sm tabular-nums text-emerald-800">Peso esperado: {numero(fila.pesoLb, 2)} lb · {numero(fila.pesoG, 0)} g</p></article>)}</div><table className="mt-3 hidden w-full text-left text-sm md:table"><thead className="border-b text-slate-600"><tr><th className="py-2">Día</th><th>g/ave/día</th><th>Total lb</th><th>Total g</th><th>Peso/ave lb</th><th>Peso/ave g</th></tr></thead><tbody>{plan.filas.map((fila) => <tr className="border-b border-slate-100 tabular-nums" key={fila.dia}><td className="py-2">{fila.dia}</td><td>{numero(fila.gramosPorAve)}</td><td>{numero(fila.totalLb)}</td><td>{numero(fila.totalG)}</td><td>{numero(fila.pesoLb, 2)}</td><td>{numero(fila.pesoG, 0)}</td></tr>)}</tbody></table></div>
  </section>;
}
