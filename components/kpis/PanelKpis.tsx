"use client";

import { Area, AreaChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import type { EstadoDkpi } from "@/lib/dkpi-calculos";

type Datos = ReturnType<typeof import("@/lib/dkpi-calculos").calcularDkpis>;
type DatosPanel = Omit<Datos, "finanzas" | "resumen"> & { resumen: Pick<Datos["resumen"], "cv">; finanzas?: Datos["finanzas"] };
const colores: Record<EstadoDkpi, string> = { verde: "bg-emerald-50 text-emerald-900", amarillo: "bg-amber-50 text-amber-950", rojo: "bg-rose-50 text-rose-900", info: "bg-slate-100 text-slate-900" };
const usd = (n: number) => `$${n.toFixed(2)}`;

export function TarjetaScore({ score, compacto = false }: { score: Datos["score"]; compacto?: boolean }) {
  return <section className="tarjeta min-w-0 p-4 sm:p-5" aria-label="Score del lote">
    <div className="flex items-center gap-4"><div className="grid size-20 shrink-0 place-items-center rounded-full border-4 border-teal-700 text-3xl font-bold tabular-nums text-slate-950">{score.total.toFixed(1)}</div><div><p className="text-sm font-medium text-slate-600">Score del lote</p><h2 className="text-xl font-semibold text-slate-950">{score.nivel}</h2></div></div>
    {!compacto && <ul className="mt-4 divide-y divide-slate-200">{score.detalle.map((item) => <li key={item.clave} className="grid grid-cols-[1fr_auto] gap-2 py-2 text-sm"><span className="font-medium text-slate-800">{item.nombre}<span className="ml-2 text-xs text-slate-500">{item.puntos} pts × {item.peso}%</span><span className="block text-xs text-slate-600">{item.mejora}</span></span><span className="tabular-nums font-semibold text-slate-900">+{item.aporte.toFixed(1)}</span></li>)}</ul>}
  </section>;
}

function GraficaBiomasa({ datos }: { datos: Datos["graficas"]["serieBio"] }) {
  return <section className="tarjeta min-w-0 p-4"><h2 className="font-semibold text-slate-900">Biomasa desde el día 0</h2>{datos.length ? <div className="mt-3 h-64"><ResponsiveContainer><AreaChart data={datos}><CartesianGrid vertical={false} stroke="#e2e8f0"/><XAxis dataKey="fecha" tick={{ fontSize: 11 }}/><YAxis tick={{ fontSize: 11 }}/><Tooltip/><Area dataKey="biomasa" name="Biomasa viva (lb)" type="monotone" stroke="#0f766e" fill="#99f6e4"/></AreaChart></ResponsiveContainer></div> : <p className="py-10 text-center text-sm text-slate-600">Sin controles de peso para calcular la biomasa.</p>}</section>;
}

function GraficaPesos({ datos }: { datos: Datos["graficas"]["pesos"] }) {
  return <section className="tarjeta min-w-0 p-4"><h2 className="font-semibold text-slate-900">Peso real vs. esperado</h2>{datos.length ? <div className="mt-3 h-64"><ResponsiveContainer><LineChart data={datos}><CartesianGrid vertical={false} stroke="#e2e8f0"/><XAxis dataKey="edad" tickFormatter={(n) => `D${n}`} tick={{ fontSize: 11 }}/><YAxis tick={{ fontSize: 11 }}/><Tooltip/><Line dataKey="peso" name="Peso real (lb)" stroke="#0f766e" strokeWidth={2}/><Line dataKey="esperado" name="Peso esperado (lb)" stroke="#64748b" strokeDasharray="5 4" connectNulls/></LineChart></ResponsiveContainer></div> : <p className="py-10 text-center text-sm text-slate-600">Sin datos de peso.</p>}<div className="mt-2 flex gap-4 text-xs text-slate-700"><span>● Peso real (lb)</span><span className="text-slate-500">┄ Peso esperado (lb)</span></div></section>;
}

function GraficaMortalidad({ datos }: { datos: { fecha: string; aves: number }[] }) {
  return <section className="tarjeta min-w-0 p-4"><h2 className="font-semibold text-slate-900">Mortalidad acumulada</h2>{datos.length ? <div className="mt-3 h-64"><ResponsiveContainer><ScatterChart><CartesianGrid vertical={false} stroke="#e2e8f0"/><XAxis dataKey="fecha" name="Fecha" type="category"/><YAxis dataKey="aves" name="Aves acumuladas" allowDecimals={false}/><Tooltip cursor={{ strokeDasharray: "3 3" }}/><Scatter data={datos} fill="#be123c"/></ScatterChart></ResponsiveContainer></div> : <p className="py-10 text-center text-sm text-slate-600">Sin bajas registradas.</p>}</section>;
}

function TablaCostos({ filas }: { filas: Datos["finanzas"]["categorias"] }) {
  const tonos = ["#0f766e", "#2563eb", "#d97706", "#7c3aed", "#be123c", "#475569"];
  return <section className="tarjeta min-w-0 p-4"><h2 className="font-semibold text-slate-900">Distribución de costos</h2>{filas.length ? <><div className="mt-3 h-56"><ResponsiveContainer><PieChart><Pie data={filas} dataKey="monto" nameKey="categoria" outerRadius={82} label={({ name }) => name}>{filas.map((fila, i) => <Cell key={fila.categoria} fill={tonos[i % tonos.length]}/>)}</Pie><Tooltip formatter={(v) => usd(Number(v))}/></PieChart></ResponsiveContainer></div><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-slate-600"><th className="py-2">Categoría</th><th className="py-2 text-right">Monto</th><th className="py-2 text-right">%</th></tr></thead><tbody>{filas.map((fila) => <tr key={fila.categoria} className="border-t border-slate-200"><td className="py-2 text-slate-900">{fila.categoria}</td><td className="py-2 text-right tabular-nums text-slate-900">{usd(fila.monto)}</td><td className="py-2 text-right tabular-nums text-slate-900">{fila.pct.toFixed(2)} %</td></tr>)}</tbody></table></div></> : <p className="py-10 text-center text-sm text-slate-600">Sin costos registrados.</p>}</section>;
}

export function PanelKpis({ datos, admin }: { datos: DatosPanel; admin: boolean }) {
  const finanzas = datos.finanzas;
  return <div className="space-y-5">
    <TarjetaScore score={datos.score}/>
    <section><h2 className="mb-3 text-lg font-semibold text-slate-950">Producción</h2><div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{datos.kpis.filter((item) => admin || item.nombre !== "Alimento por libra producida").map((item) => <article key={item.nombre} className="tarjeta min-w-0 p-4"><h3 className="text-sm font-medium text-slate-700">{item.nombre}</h3><p className="mt-2 text-2xl font-semibold tabular-nums text-slate-950">{item.valor === null ? "Sin datos" : item.nombre === "Alimento por libra producida" ? usd(item.valor) : `${item.valor.toFixed(2)} ${item.unidad}`}</p><span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${colores[item.estado as EstadoDkpi]}`}>{item.estado === "info" ? "Sin evaluar" : item.estado}</span>{item.nombre === "Engorde por día" && item.valor !== null && <p className="mt-1 text-sm tabular-nums text-slate-700">{Math.round(item.gramos ?? 0).toString().padStart(4, "0")} g por día</p>}{item.nombre === "Merma de peso" && item.extra !== null && item.extra !== undefined && <p className="mt-1 text-sm tabular-nums text-slate-700">{item.extra.toFixed(2)} lb perdidas</p>}{item.nombre === "Uniformidad" && item.valor !== null && <p className="mt-1 text-sm tabular-nums text-slate-700">CV: {datos.resumen.cv?.toFixed(2)} %</p>}</article>)}</div></section>
    {admin && finanzas && <section><h2 className="mb-3 text-lg font-semibold text-slate-950">Finanzas</h2><div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{[["Costo por libra producida", usd(finanzas.costoLb)], ["Rentabilidad", `${finanzas.rentabilidad.toFixed(2)} %`], ["Costo de alimento", `${finanzas.pctAlimento.toFixed(2)} %`], ["Punto de equilibrio", `${Math.ceil(finanzas.puntoEqAves)} aves · ${usd(finanzas.puntoEqPrecio)}/lb`], ["Recuperado por dólar invertido", `${finanzas.roi.toFixed(2)} ×`], ["Margen por libra", `${usd(finanzas.margenLb)}/lb`], ["Costo por ave", usd(finanzas.costoAve)], ["Costo alimento por ave", `${usd(finanzas.costoAlimentoAve)} · ${usd(finanzas.costoAliLb)}/lb`], ["Precio mínimo recomendado", `${usd(finanzas.precioMinObjetivo)}/lb`]].map(([titulo, valor]) => <article key={titulo} className="tarjeta min-w-0 p-4"><h3 className="text-sm font-medium text-slate-700">{titulo}</h3><p className="mt-2 break-words text-2xl font-semibold tabular-nums text-slate-950">{valor}</p></article>)}</div></section>}
    <section><h2 className="mb-3 text-lg font-semibold text-slate-950">Gráficos</h2><div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-2"><GraficaBiomasa datos={datos.graficas.serieBio}/><GraficaPesos datos={datos.graficas.pesos}/><GraficaMortalidad datos={datos.graficas.mortalidad}/>{admin && finanzas && <TablaCostos filas={finanzas.categorias}/>}</div></section>
  </div>;
}
