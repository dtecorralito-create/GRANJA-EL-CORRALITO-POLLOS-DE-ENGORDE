"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Props = { economicos?: { id_lote: string; ingresos: number; gastos: number }[]; productivos: { id_lote: string; mortalidad: number; peso: number; curva: number }[] };

export default function GraficasInicio({ economicos, productivos }: Props) {
  return <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
    {economicos && <section className="tarjeta min-w-0"><h2>Ingresos y gastos por lote</h2><div className="h-64 w-full"><ResponsiveContainer><BarChart data={economicos}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="id_lote" hide /><YAxis /><Tooltip /><Bar dataKey="ingresos" name="Ingresos" fill="#16845b" radius={[4, 4, 0, 0]} /><Bar dataKey="gastos" name="Gastos" fill="#d18a27" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>{economicos.map(x => <p key={x.id_lote} className="truncate text-sm">{x.id_lote}: <span className="tabular-nums">${x.ingresos.toFixed(2)} / ${x.gastos.toFixed(2)}</span></p>)}</section>}
    <section className="tarjeta min-w-0"><h2>Mortalidad acumulada por lote (%)</h2><div className="h-64 w-full"><ResponsiveContainer><BarChart data={productivos}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="id_lote" hide /><YAxis /><Tooltip /><Bar dataKey="mortalidad" name="Mortalidad %" fill="#c45b53" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>{productivos.map(x => <p key={x.id_lote} className="truncate text-sm">{x.id_lote}: <span className="tabular-nums">{x.mortalidad.toFixed(2)}%</span></p>)}</section>
    <section className="tarjeta min-w-0 lg:col-span-2"><h2>Peso actual frente a referencia por lote (lb)</h2><div className="h-64 w-full"><ResponsiveContainer><LineChart data={productivos}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="id_lote" hide /><YAxis /><Tooltip /><Line dataKey="peso" name="Peso actual" stroke="#245b86" strokeWidth={2} /><Line dataKey="curva" name="Curva de referencia" stroke="#94a3b8" strokeDasharray="5 4" /></LineChart></ResponsiveContainer></div>{productivos.map(x => <p key={x.id_lote} className="truncate text-sm">{x.id_lote}: <span className="tabular-nums">{x.peso.toFixed(2)} lb / {x.curva ? `${x.curva.toFixed(2)} lb` : "sin referencia"}</span></p>)}</section>
  </div>;
}
