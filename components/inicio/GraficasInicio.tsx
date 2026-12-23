"use client";

import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Fila = { etiqueta: string; ingresos: number };
type Props = { economicos?: { id_lote: string; ingresos: number; gastos: number }[]; semanales?: Fila[] };

const usd = (valor: number) => `$${valor.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function GraficasInicio({ economicos = [], semanales = [] }: Props) {
  const [vista, setVista] = useState<"semana" | "lote">("semana");
  const datos = useMemo(() => vista === "semana" ? semanales : economicos.map((fila) => ({ etiqueta: fila.id_lote, ingresos: fila.ingresos })), [economicos, semanales, vista]);
  const maximo = Math.max(...datos.map((fila) => fila.ingresos), 0);

  return <section aria-labelledby="titulo-resumen" className="rounded-2xl border border-gray-200 bg-card p-4 sm:p-6">
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 id="titulo-resumen" className="text-lg font-semibold text-gray-900">Resumen</h2><p className="text-sm text-gray-600">Ingresos autorizados</p></div><div className="inline-flex rounded-full bg-gray-100 p-1" aria-label="Agrupar ingresos"><button type="button" aria-pressed={vista === "semana"} onClick={() => setVista("semana")} className={`min-h-9 rounded-full px-3 text-sm font-medium ${vista === "semana" ? "bg-card text-emerald-700 shadow-sm" : "text-gray-600"}`}>Por semana</button><button type="button" aria-pressed={vista === "lote"} onClick={() => setVista("lote")} className={`min-h-9 rounded-full px-3 text-sm font-medium ${vista === "lote" ? "bg-card text-emerald-700 shadow-sm" : "text-gray-600"}`}>Por lote</button></div></div>
    {datos.length ? <div className="h-64 w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={datos} margin={{ top: 8, right: 8, left: -15, bottom: 0 }}><defs><linearGradient id="ingresos-verde" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--color-emerald-700)" stopOpacity={0.9} /><stop offset="100%" stopColor="var(--color-emerald-700)" stopOpacity={0.15} /></linearGradient></defs><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="etiqueta" axisLine={false} tickLine={false} tick={{ fill: "var(--color-gray-600)", fontSize: 12 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "var(--color-gray-600)", fontSize: 12 }} tickFormatter={(valor: number) => `$${valor}`} width={58} /><Tooltip cursor={{ fill: "var(--color-emerald-50)" }} contentStyle={{ border: "1px solid var(--border)", borderRadius: 14, boxShadow: "0 8px 24px rgba(17,24,39,.08)" }} formatter={(valor) => [usd(Number(valor)), "Ingresos"]} labelStyle={{ color: "var(--color-gray-900)", fontWeight: 600 }} /><Bar dataKey="ingresos" radius={[7, 7, 0, 0]} maxBarSize={48}>{datos.map((fila, indice) => <Cell key={`${fila.etiqueta}-${indice}`} fill={fila.ingresos === maximo ? "var(--color-emerald-700)" : "url(#ingresos-verde)"} />)}</Bar></BarChart></ResponsiveContainer></div> : <div className="grid h-64 place-items-center text-sm text-gray-600">Aún no hay ingresos autorizados para mostrar.</div>}
  </section>;
}
