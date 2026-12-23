"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type PuntoPeso = { edad: number; real: number | null; cobb: number | null };
type PuntoConsumo = { fecha: string; etiqueta: string; alimento: number; bajas: number };

const TooltipClaro = ({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) => {
  if (!active || !payload?.length) return null;
  return <div className="rounded-lg border border-slate-200 bg-card px-3 py-2 text-sm shadow-lg"><p className="font-medium">{label}</p>{payload.map((dato) => <p key={dato.name} style={{ color: dato.color }}>{dato.name}: <span className="tabular-nums">{dato.value.toLocaleString("es-SV", { maximumFractionDigits: 0 })}</span>{dato.name === "Alimento" ? " g" : dato.name === "Cobb" || dato.name === "Peso real" ? " g" : " aves"}</p>)}</div>;
};

export function GraficaCrecimiento({ datos }: { datos: PuntoPeso[] }) {
  return <section className="tarjeta min-w-0 p-4 sm:p-5"><h2 className="text-base font-semibold text-slate-900">Curva de crecimiento</h2><p className="mt-1 text-sm text-slate-500">Peso promedio por ave, gramos · real y referencia Cobb</p>{datos.length ? <div className="mt-3 h-64 w-full"><ResponsiveContainer><LineChart data={datos} margin={{ top: 12, right: 8, left: -18, bottom: 2 }}><CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3"/><XAxis dataKey="edad" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} tickFormatter={(v) => `D${v}`}/><YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12 }} tickFormatter={(v) => `${v}`}/><Tooltip content={<TooltipClaro/>}/><Line type="monotone" dataKey="cobb" name="Cobb" stroke="var(--color-gray-500)" strokeDasharray="5 5" strokeWidth={2} dot={false} connectNulls/><Line type="monotone" dataKey="real" name="Peso real" stroke="var(--color-emerald-700)" strokeWidth={2.5} dot={{ r: 3 }} connectNulls/></LineChart></ResponsiveContainer></div> : <p className="mt-8 rounded-lg bg-slate-50 p-5 text-center text-sm text-slate-600">Sin controles de peso para mostrar. Registra el primer peso semanal.</p>}</section>;
}

export function GraficaConsumo({ datos }: { datos: PuntoConsumo[] }) {
  const hayDatos = datos.some((punto) => punto.alimento > 0 || punto.bajas > 0);
  return <section className="tarjeta min-w-0 p-4 sm:p-5"><h2 className="text-base font-semibold text-slate-900">Consumo y bajas</h2><p className="mt-1 text-sm text-slate-500">Actividad de los últimos 7 días</p>{hayDatos ? <div className="mt-3 h-64 w-full"><ResponsiveContainer><BarChart data={datos} margin={{ top: 12, right: 8, left: -18, bottom: 2 }}><CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3"/><XAxis dataKey="etiqueta" tickLine={false} axisLine={false} tick={{ fontSize: 11 }}/><YAxis yAxisId="alimento" tickLine={false} axisLine={false} tick={{ fontSize: 11 }}/><YAxis yAxisId="bajas" orientation="right" hide/><Tooltip content={<TooltipClaro/>}/><Bar yAxisId="alimento" dataKey="alimento" name="Alimento" fill="var(--color-emerald-700)" radius={[4, 4, 0, 0]} maxBarSize={28}/><Bar yAxisId="bajas" dataKey="bajas" name="Bajas" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={28}/></BarChart></ResponsiveContainer></div> : <p className="mt-8 rounded-lg bg-slate-50 p-5 text-center text-sm text-slate-600">Sin registros de alimento o bajas en los últimos 7 días.</p>}<div className="mt-1 flex flex-wrap gap-4 text-xs text-slate-600"><span><i className="mr-1 inline-block size-2 rounded-sm bg-primary"/>Alimento (lb)</span><span><i className="mr-1 inline-block size-2 rounded-sm bg-amber-500"/>Bajas (aves)</span></div></section>;
}
