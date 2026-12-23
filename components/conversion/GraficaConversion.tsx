"use client";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { SemanaConversion } from "@/lib/conversion-calculos";
export function GraficaConversion({ datos }: { datos: SemanaConversion[] }) {
  const filas = datos.filter((fila) => fila.real != null || fila.esperada != null);
  return <section className="tarjeta min-w-0 p-4 sm:p-5"><h2 className="text-base font-semibold">ICA real frente a referencia</h2><p className="mt-1 text-sm text-slate-600">Libras de alimento por libra de ganancia · menos es mejor</p>{filas.length ? <div className="mt-3 h-64 w-full"><ResponsiveContainer><LineChart data={filas} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}><CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3"/><XAxis dataKey="semana" tickLine={false} axisLine={false} tickFormatter={(v) => `S${v}`}/><YAxis tickLine={false} axisLine={false} width={42}/><Tooltip formatter={(v) => [Number(v).toFixed(2), "ICA"]} labelFormatter={(v) => `Semana ${v}`}/><Line dataKey="real" name="ICA real" stroke="var(--color-emerald-700)" strokeWidth={2.5} dot={{ r: 3 }} connectNulls/><Line dataKey="esperada" name="Referencia" stroke="var(--color-gray-500)" strokeDasharray="5 5" strokeWidth={2} dot={false} connectNulls/></LineChart></ResponsiveContainer></div> : <p className="mt-6 rounded-lg bg-slate-50 p-4 text-center text-sm text-slate-600">Sin datos suficientes para graficar. Registra alimento y peso semanal.</p>}</section>;
}

