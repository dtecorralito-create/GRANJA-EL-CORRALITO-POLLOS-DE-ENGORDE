"use client";

import { useState } from "react";
import { Area, AreaChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { serieVentas, ventasPorTipo } from "@/lib/resumen-lote";

const VISTAS = [["acumulado", "Acumulado"], ["dia", "Por día"], ["tipo", "Por tipo"]] as const;
const COLORES = ["var(--color-emerald-700)", "#d97706", "#2563eb", "#7c3aed", "#be123c"];
const TRAZOS = ["0", "6 4", "2 4", "10 4", "4 2"];
const COLOR_TIPO: Record<string, string> = { Vivo: "var(--color-emerald-700)", Procesado: "#d97706", "Ingresos extra": "#2563eb" };
const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const eje = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
const dia = (iso: string) => `${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}`;

function Leyenda({ items }: { items: [string, string, boolean?][] }) {
  return <ul className="m-0 mb-2 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-sm text-gray-700">{items.map(([nombre, color, punteada]) => <li key={nombre} className="inline-flex items-center gap-2 [overflow-wrap:anywhere]"><span aria-hidden="true" className="w-5 shrink-0 border-t-[3px]" style={{ borderColor: color, borderStyle: punteada ? "dashed" : "solid" }} />{nombre}</li>)}</ul>;
}

export default function GraficaVentas({ serie, tipos, invertido, lotes }: { serie: ReturnType<typeof serieVentas>; tipos: ReturnType<typeof ventasPorTipo>; invertido: number; lotes: { id: string; nombre: string }[] }) {
  const [vista, setVista] = useState<(typeof VISTAS)[number][0]>("acumulado");
  const total = serie.at(-1)?.acumulado ?? 0;
  const mejor = serie.reduce<(typeof serie)[number] | null>((m, f) => !m || f.total > m.total ? f : m, null);
  const falta = invertido - total;
  const conVentas = lotes.filter((l) => serie.some((f) => f.porLote[l.id]));
  const porDia = serie.map((f) => ({ fecha: f.fecha, ...Object.fromEntries(conVentas.map((l, i) => [`l${i}`, f.porLote[l.id] ?? 0])) }));
  const margen = { top: 10, right: 12, left: 0, bottom: 0 };
  // Van sueltos: Recharts no reconoce los ejes dentro de un fragmento.
  const rejilla = <CartesianGrid stroke="var(--border)" vertical={false} />;
  const ejeX = <XAxis dataKey="fecha" tickFormatter={dia} tickLine={false} axisLine={false} tick={{ fontSize: 12 }} minTickGap={18} />;
  const alto = vista === "acumulado" ? Math.max(total, invertido) : mejor?.total ?? 0;
  const paso = 10 ** Math.floor(Math.log10(Math.max(alto, 1)));
  const tope = Math.ceil((alto * 1.02) / paso) * paso;
  const ejeY = <YAxis tickFormatter={eje} tickLine={false} axisLine={false} tick={{ fontSize: 12 }} width={56} domain={[0, tope]} />;

  return <section aria-labelledby="titulo-ventas-inicio" className="tarjeta">
    <h2 id="titulo-ventas-inicio" className="mb-3 font-bold">Ventas</h2>
    {!serie.length ? <p className="py-10 text-center text-gray-600">Aún no hay ventas autorizadas en los lotes activos.</p> : <>
      <div role="group" aria-label="Forma de ver las ventas" className="mb-4 flex rounded-xl border border-gray-200 bg-gray-50 p-1">{VISTAS.map(([clave, nombre]) => <button key={clave} type="button" aria-pressed={vista === clave} onClick={() => setVista(clave)} className={`min-h-11 flex-1 rounded-lg px-1 font-semibold ${vista === clave ? "bg-primary text-primary-foreground" : "text-gray-900"}`}>{nombre}</button>)}</div>
      {vista === "acumulado" && <>
        <Leyenda items={[["Ingresos", COLORES[0]], ["Invertido", "var(--color-gray-600)", true]]} />
        <div className="h-60"><ResponsiveContainer><AreaChart data={serie} margin={margen}>{rejilla}{ejeX}{ejeY}<Tooltip formatter={(v) => [usd(Number(v)), "Ingresos acumulados"]} labelFormatter={(f) => dia(String(f))} /><Area dataKey="acumulado" type="linear" stroke={COLORES[0]} strokeWidth={3} fill={COLORES[0]} fillOpacity={0.15} dot={serie.length === 1} isAnimationActive={false} />{invertido > 0 && <ReferenceLine y={invertido} stroke="var(--color-gray-600)" strokeWidth={2} strokeDasharray="6 4" />}</AreaChart></ResponsiveContainer></div>
        <p className="mb-0 mt-3">{invertido <= 0 ? <>Llevas <strong className="tabular-nums">{usd(total)}</strong> en ingresos.</> : falta > 0 ? <>Has recuperado el <strong className="tabular-nums">{Math.floor((total / invertido) * 100)} %</strong> de lo invertido. Faltan <strong className="tabular-nums">{usd(falta)}</strong>.</> : <>Ya recuperaste lo invertido hasta hoy y llevas <strong className="tabular-nums">{usd(-falta)}</strong> a favor.</>}</p>
      </>}
      {vista === "dia" && <>
        <Leyenda items={conVentas.map((l, i) => [l.nombre, COLORES[i % COLORES.length], i > 0])} />
        <div className="h-60"><ResponsiveContainer><LineChart data={porDia} margin={margen}>{rejilla}{ejeX}{ejeY}<Tooltip formatter={(v, n) => [usd(Number(v)), String(n)]} labelFormatter={(f) => dia(String(f))} />{conVentas.map((l, i) => <Line key={l.id} dataKey={`l${i}`} name={l.nombre} type="linear" stroke={COLORES[i % COLORES.length]} strokeWidth={3} strokeDasharray={TRAZOS[i % TRAZOS.length]} dot={{ r: 3, strokeDasharray: "0" }} isAnimationActive={false} />)}</LineChart></ResponsiveContainer></div>
        {mejor && <p className="mb-0 mt-3">Mejor día: <strong className="tabular-nums">{dia(mejor.fecha)}, {usd(mejor.total)}</strong>.</p>}
      </>}
      {vista === "tipo" && <div className="flex flex-wrap items-center gap-5">
        <div className="size-44 shrink-0"><ResponsiveContainer><PieChart><Pie data={tipos} dataKey="monto" nameKey="tipo" innerRadius="62%" outerRadius="100%" stroke="var(--card)" strokeWidth={3} isAnimationActive={false}>{tipos.map((t) => <Cell key={t.tipo} fill={COLOR_TIPO[t.tipo]} />)}</Pie><Tooltip formatter={(v, n) => [usd(Number(v)), String(n)]} /></PieChart></ResponsiveContainer></div>
        <dl className="m-0 grid min-w-40 flex-1 gap-3">{tipos.map((t) => <div key={t.tipo}><dt className="flex items-center gap-2 text-gray-700"><span aria-hidden="true" className="size-3 rounded-sm" style={{ background: COLOR_TIPO[t.tipo] }} />{t.tipo}, {total > 0 ? ((t.monto / total) * 100).toFixed(0) : 0} %</dt><dd className="m-0 font-bold tabular-nums">{usd(t.monto)}{t.aves != null && <span className="font-normal text-gray-600"> {t.aves} aves</span>}</dd></div>)}<div className="border-t border-gray-200 pt-2"><dt className="text-gray-700">Total</dt><dd className="m-0 text-lg font-bold tabular-nums">{usd(total)}</dd></div></dl>
      </div>}
    </>}
  </section>;
}
