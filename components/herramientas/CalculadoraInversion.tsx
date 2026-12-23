"use client";

import { useMemo, useState } from "react";
import { TIPOS_ALIMENTO } from "@/lib/alimento";
import { alimentoPorEtapa, avesFinales, avesPromedio, calcularInversion, planCompras, type Escenario, type FilaCurvaInv } from "@/lib/calculadora-inversion";

export type LoteInversion = {
  id: string; galpon: string; genetica: string; dia: number; diaObjetivo: number; vivas: number; invertido: number;
  desglose: { categoria: string; monto: number }[]; ultimoPeso: { edad: number; pesoLb: number } | null;
  avesVendidas: number; lbVendidas: number; ingresos: number;
};
type Props = {
  lotes: LoteInversion[]; curvas: Record<string, FilaCurvaInv[]>; bultoLb: number; precioLbVenta: number;
  bodega: { tipo: string; saldoLb: number; costoLb: number }[]; mermaReal: number | null; precioPollito: number;
};

const OTROS = ["Transporte", "Sanidad / Vacunas", "Cama / Viruta", "Gas / Calefacción", "Energía y agua", "Otros"];
const num = (v: string) => { const x = Number(String(v).replace(",", ".")); return Number.isFinite(x) ? x : 0; };
const usd = (x: number) => new Intl.NumberFormat("es-SV", { style: "currency", currency: "USD" }).format(x);
const nf = (x: number, d = 1) => new Intl.NumberFormat("es-SV", { maximumFractionDigits: d }).format(x);
const campo = "mt-1 min-h-11 w-full rounded-lg border border-gray-300 bg-card px-3 text-base tabular-nums";
const etiqueta = "block text-sm font-medium text-gray-800";

export function CalculadoraInversion({ lotes, curvas, bultoLb, precioLbVenta, bodega, mermaReal, precioPollito }: Props) {
  const [loteId, setLoteId] = useState(lotes[0]?.id ?? "");
  const lote = lotes.find((l) => l.id === loteId) ?? null;
  const [avesLibre, setAvesLibre] = useState("300");
  const [sacrificioLibre, setSacrificioLibre] = useState("45");
  const [sacrificioLote, setSacrificioLote] = useState<Record<string, string>>({});
  const [mortalidad, setMortalidad] = useState("");
  const [precioPollitoTxt, setPrecioPollitoTxt] = useState(precioPollito ? precioPollito.toFixed(2) : "");
  const costoBodega = (tipo: string) => bodega.find((b) => b.tipo === tipo)?.costoLb ?? 0;
  const costoPorDefecto = bodega.filter((b) => b.costoLb > 0).reduce((s, b, _, a) => s + b.costoLb / a.length, 0);
  const [tipos, setTipos] = useState<Record<string, string>>({ Preinicial: "Preinicial", Inicial: "Inicial", Engorde: "Engorde", Finalizador: "Finalizador" });
  const [precios, setPrecios] = useState<Record<string, string>>({});
  const [usarBodega, setUsarBodega] = useState(true);
  const [maizLb, setMaizLb] = useState("");
  const [maizPrecio, setMaizPrecio] = useState(costoBodega("Maíz quebrado") ? costoBodega("Maíz quebrado").toFixed(3) : "");
  const [manoObra, setManoObra] = useState("");
  const [otros, setOtros] = useState<Record<string, string>>({});
  const [pesoManual, setPesoManual] = useState("");
  const [modoMerma, setModoMerma] = useState<"menudencias" | "canal" | "real" | "otra">(mermaReal ? "real" : "menudencias");
  const [mermaOtra, setMermaOtra] = useState("22");
  const [escenarios, setEscenarios] = useState<{ aves: string; tipo: "Vivo" | "Procesado"; precio: string }[]>([{ aves: "", tipo: "Vivo", precio: precioLbVenta.toFixed(2) }]);

  const genetica = lote?.genetica ?? "Cobb 500";
  const curva = useMemo(() => curvas[genetica] ?? Object.values(curvas)[0] ?? [], [curvas, genetica]);
  const sacrificio = Math.max(1, Math.round(lote ? num(sacrificioLote[lote.id] ?? String(lote.diaObjetivo)) : num(sacrificioLibre)));
  const diaDesde = lote ? lote.dia + 1 : 1;
  const avesInicio = lote ? lote.vivas : Math.max(0, Math.round(num(avesLibre)));
  const mortalidadPct = mortalidad === "" ? (lote ? 1 : 5) : num(mortalidad);
  const finales = avesFinales(avesInicio, mortalidadPct);
  const refPeso = (dia: number) => Number(curva.find((f) => f.edad_dias === dia)?.peso_lb ?? curva.at(-1)?.peso_lb ?? 0);
  // Peso al sacrificio: último control del lote proyectado con la curva; si no hay, la curva.
  const pesoSugerido = lote?.ultimoPeso && refPeso(lote.ultimoPeso.edad) > 0 ? lote.ultimoPeso.pesoLb * refPeso(sacrificio) / refPeso(lote.ultimoPeso.edad) : refPeso(sacrificio);
  const pesoVivo = pesoManual ? num(pesoManual) : pesoSugerido;
  const mermaPct = modoMerma === "menudencias" ? 21.5 : modoMerma === "canal" ? 26.5 : modoMerma === "real" ? (mermaReal ?? 21.5) : num(mermaOtra);
  // La mano de obra se paga una sola vez, al cierre del lote.
  const manoYaPagada = lote?.desglose.find((d) => d.categoria === "Mano de obra")?.monto ?? 0;

  const etapasLb = useMemo(() => alimentoPorEtapa(curva, diaDesde, sacrificio, avesPromedio(avesInicio, mortalidadPct)), [curva, diaDesde, sacrificio, avesInicio, mortalidadPct]);
  const precioDe = (etapa: string) => { const t = tipos[etapa] ?? etapa; return precios[etapa] !== undefined ? num(precios[etapa]) : costoBodega(t) || costoPorDefecto; };
  const filasCompra = [
    ...etapasLb.map((e) => ({ etapa: `${e.etapa} (días ${e.desde}–${e.hasta})`, clave: e.etapa as string, tipo: tipos[e.etapa] ?? e.etapa, lb: e.lb, precioLb: precioDe(e.etapa) })),
    ...(num(maizLb) > 0 ? [{ etapa: "Maíz quebrado (color)", clave: "maiz", tipo: "Maíz quebrado", lb: num(maizLb), precioLb: num(maizPrecio) }] : []),
  ];
  const stock = usarBodega ? Object.fromEntries(bodega.map((b) => [b.tipo, b.saldoLb])) : {};
  const compras = planCompras(filasCompra, stock, bultoLb);
  const otrosLista = [{ concepto: "Mano de obra (pago al cierre)", monto: num(manoObra) }, ...OTROS.map((c) => ({ concepto: c, monto: num(otros[c] ?? "") }))].filter((o) => o.monto > 0);
  const esc: Escenario[] = escenarios.map((e) => ({ aves: Math.round(num(e.aves)), tipo: e.tipo, precioLb: num(e.precio) }));
  const r = calcularInversion({
    yaInvertido: lote?.invertido ?? 0, costoPollitos: lote ? 0 : avesInicio * num(precioPollitoTxt), alimento: compras, otros: otrosLista,
    avesFinales: finales, pesoVivoAveLb: pesoVivo, mermaPct, avesVendidasPrevias: lote?.avesVendidas ?? 0, lbVendidasPrevias: lote?.lbVendidas ?? 0,
    ingresosPrevios: lote?.ingresos ?? 0, escenarios: esc,
  });
  const cambiarEsc = (i: number, k: "aves" | "tipo" | "precio", v: string) => setEscenarios((a) => a.map((e, j) => (j === i ? { ...e, [k]: v } : e)));
  const veredicto = r.avesEnEscenarios === 0 ? null : r.gananciaTotal > 0 && r.roiTotalPct >= 20 ? { t: "Sí conviene", c: "bg-green-50 text-green-900 border-green-200" } : r.gananciaTotal > 0 ? { t: "Conviene con cuidado: ganancia baja", c: "bg-amber-50 text-amber-900 border-amber-200" } : { t: "No conviene: con estos precios pierdes", c: "bg-red-50 text-red-900 border-red-200" };

  return <section className="space-y-5">
    {/* 1. Datos */}
    <div className="tarjeta space-y-4 p-4 sm:p-6">
      <h2 className="text-lg font-semibold">1. Datos del lote</h2>
      <label className={etiqueta}>Calcular para
        <select className={campo} value={loteId} onChange={(e) => { setLoteId(e.target.value); setPesoManual(""); setMortalidad(""); }}>
          <option value="">Lote nuevo (cálculo libre)</option>{lotes.map((l) => <option key={l.id} value={l.id}>{l.id}{l.galpon ? ` · ${l.galpon}` : ""}</option>)}
        </select>
      </label>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {lote ? <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700 sm:col-span-2">{nf(lote.vivas, 0)} aves vivas · día {lote.dia} · ya invertido {usd(lote.invertido)}{lote.avesVendidas ? ` · vendidas ${nf(lote.avesVendidas, 0)} aves (${usd(lote.ingresos)})` : ""}</p>
          : <>
            <label className={etiqueta}>Aves a comprar<input className={campo} inputMode="numeric" type="number" min="0" value={avesLibre} onChange={(e) => setAvesLibre(e.target.value)} /></label>
            <label className={etiqueta}>Precio por pollito (USD)<input className={campo} inputMode="decimal" type="number" min="0" step="0.01" value={precioPollitoTxt} onChange={(e) => setPrecioPollitoTxt(e.target.value)} /></label>
          </>}
        <label className={etiqueta}>Día de sacrificio<input className={campo} inputMode="numeric" type="number" min={diaDesde} value={lote ? (sacrificioLote[lote.id] ?? String(lote.diaObjetivo)) : sacrificioLibre} onChange={(e) => lote ? setSacrificioLote((a) => ({ ...a, [lote.id]: e.target.value })) : setSacrificioLibre(e.target.value)} /></label>
        <label className={etiqueta}>Mortalidad esperada (%)<input className={campo} inputMode="decimal" type="number" min="0" max="100" step="0.5" value={mortalidad} placeholder={lote ? "1" : "5"} onChange={(e) => setMortalidad(e.target.value)} /></label>
      </div>
      <p className="text-sm text-gray-600">Aves esperadas al sacrificio: <strong>{nf(finales, 0)}</strong>{lote ? ` · faltan ${Math.max(0, sacrificio - lote.dia)} días` : ` · ${sacrificio} días de crianza`}</p>
    </div>

    {/* 2. Alimento */}
    <div className="tarjeta space-y-3 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">2. Alimento por etapa {lote ? "(lo que falta)" : ""}</h2>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={usarBodega} onChange={(e) => setUsarBodega(e.target.checked)} />Descontar lo que hay en bodega</label></div>
      {compras.length === 0 ? <p className="text-sm text-gray-600">No falta alimento hasta el día de sacrificio.</p> : <div className="overflow-x-auto"><table className="tabla-movil w-full min-w-[720px] text-left text-sm">
        <thead className="border-b text-gray-600"><tr><th className="py-2">Etapa</th><th>Alimento a comprar</th><th>Precio por lb</th><th>Necesario</th><th>De bodega</th><th>Comprar</th><th>Costo</th></tr></thead>
        <tbody>{compras.map((c, i) => { const clave = filasCompra[i].clave; return <tr key={c.etapa} className="border-b border-gray-100 tabular-nums">
          <td className="fila-titulo py-2 font-medium">{c.etapa}</td>
          <td data-l="Alimento">{clave === "maiz" ? "Maíz quebrado" : <select className="min-h-10 rounded border px-2" value={tipos[clave] ?? clave} onChange={(e) => setTipos((a) => ({ ...a, [clave]: e.target.value }))}>{TIPOS_ALIMENTO.map((t) => <option key={t}>{t}</option>)}</select>}</td>
          <td data-l="Precio por lb">{clave === "maiz" ? `$${nf(c.precioLb, 3)}` : <input className="min-h-10 w-24 rounded border px-2" type="number" min="0" step="0.001" inputMode="decimal" value={precios[clave] ?? (c.precioLb ? c.precioLb.toFixed(3) : "")} onChange={(e) => setPrecios((a) => ({ ...a, [clave]: e.target.value }))} />}</td>
          <td data-l="Necesario">{nf(c.lb)} lb</td><td data-l="De bodega">{nf(c.stockUsadoLb)} lb</td>
          <td data-l="Comprar"><strong>{c.bultos} bultos</strong><br /><span className="text-xs text-gray-500">{nf(c.comprarLb)} lb · {usd(c.costoCompra)}</span></td>
          <td data-l="Costo">{usd(c.costoConsumo)}</td></tr>; })}</tbody>
        <tfoot><tr className="font-semibold"><td className="fila-titulo py-2" colSpan={5}>Total alimento</td><td data-l="Comprar">{compras.reduce((s, c) => s + c.bultos, 0)} bultos · {usd(compras.reduce((s, c) => s + c.costoCompra, 0))}</td><td data-l="Costo">{usd(r.alimentoFuturo)}</td></tr></tfoot>
      </table></div>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={etiqueta}>Maíz quebrado (lb, opcional)<input className={campo} type="number" min="0" inputMode="decimal" value={maizLb} onChange={(e) => setMaizLb(e.target.value)} placeholder="0" /></label>
        <label className={etiqueta}>Precio del maíz por lb (USD)<input className={campo} type="number" min="0" step="0.001" inputMode="decimal" value={maizPrecio} onChange={(e) => setMaizPrecio(e.target.value)} /></label>
      </div>
      <p className="text-xs text-gray-500">Libras según la curva de consumo de la genética. Bultos de {nf(bultoLb, 0)} lb. &quot;Costo&quot; es lo que se comen; &quot;Comprar&quot; es lo que pagas al proveedor redondeado a bultos completos.</p>
    </div>

    {/* 3. Otros costos */}
    <div className="tarjeta space-y-3 p-4 sm:p-6">
      <h2 className="text-lg font-semibold">3. Mano de obra y otros costos {lote ? "(lo que falta)" : ""}</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className={etiqueta}>Mano de obra (pago al cierre del lote, USD)<input className={campo} type="number" min="0" step="0.01" inputMode="decimal" value={manoObra} onChange={(e) => setManoObra(e.target.value)} placeholder="0.00" /><span className="text-xs text-gray-500">{manoYaPagada > 0 ? `Ya registrado en el lote: ${usd(manoYaPagada)}. Pon aquí solo lo que falta pagar.` : "Un solo pago por todo el lote."}</span></label>
        {OTROS.map((c) => <label key={c} className={etiqueta}>{c} (USD)<input className={campo} type="number" min="0" step="0.01" inputMode="decimal" value={otros[c] ?? ""} onChange={(e) => setOtros((a) => ({ ...a, [c]: e.target.value }))} placeholder="0.00" /></label>)}
      </div>
      {lote && lote.desglose.length > 0 && <details className="rounded-lg bg-gray-50 p-3 text-sm"><summary className="cursor-pointer font-medium">Ya invertido en el lote: {usd(lote.invertido)}</summary><ul className="mt-2 grid gap-1 sm:grid-cols-2">{lote.desglose.map((d) => <li key={d.categoria} className="flex justify-between gap-2 tabular-nums"><span>{d.categoria}</span><span>{usd(d.monto)}</span></li>)}</ul></details>}
    </div>

    {/* Resumen de inversión */}
    <div className="grid gap-3 sm:grid-cols-3">
      <article className="rounded-xl bg-neutral-900 p-4 text-white"><p className="text-sm text-neutral-300">{lote ? "Falta invertir" : "Inversión necesaria"}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{usd(r.porInvertir)}</p><p className="mt-1 text-sm text-neutral-300">Efectivo para compras: {usd(r.efectivoCompra)}</p></article>
      <article className="rounded-xl border bg-card p-4"><p className="text-sm text-gray-600">Inversión total del lote</p><p className="mt-1 text-2xl font-semibold tabular-nums">{usd(r.inversionTotal)}</p><p className="mt-1 text-sm text-gray-600">{usd(r.costoAve)} por ave</p></article>
      <article className="rounded-xl border bg-card p-4"><p className="text-sm text-gray-600">Costo por libra</p><p className="mt-1 text-2xl font-semibold tabular-nums">{usd(r.costoLbVivo)} <span className="text-base font-normal">vivo</span></p><p className="mt-1 text-sm text-gray-600">{usd(r.costoLbProcesado)} procesado</p></article>
    </div>

    {/* 4. Peso y merma */}
    <div className="tarjeta space-y-3 p-4 sm:p-6">
      <h2 className="text-lg font-semibold">4. Peso y merma</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={etiqueta}>Peso vivo por ave al día {sacrificio} (lb)<input className={campo} type="number" min="0" step="0.01" inputMode="decimal" value={pesoManual} placeholder={pesoSugerido.toFixed(2)} onChange={(e) => setPesoManual(e.target.value)} /><span className="text-xs text-gray-500">{lote?.ultimoPeso ? `Sugerido: último control (día ${lote.ultimoPeso.edad}: ${nf(lote.ultimoPeso.pesoLb, 2)} lb) proyectado con la curva` : "Sugerido: curva de referencia"}</span></label>
        <fieldset><legend className={etiqueta}>Merma al procesar</legend><div className="mt-1 flex flex-wrap gap-2 text-sm">
          {([["menudencias", "Con menudencias 20–23 %"], ["canal", "Canal limpia 25–28 %"], ...(mermaReal ? [["real", `Tu merma real ${nf(mermaReal)} %`]] : []), ["otra", "Otra"]] as [typeof modoMerma, string][]).map(([v, t]) => <label key={v} className={`cursor-pointer rounded-full border px-3 py-2 ${modoMerma === v ? "border-emerald-600 bg-emerald-50 font-semibold" : ""}`}><input type="radio" className="sr-only" checked={modoMerma === v} onChange={() => setModoMerma(v)} />{t}</label>)}
          {modoMerma === "otra" && <input className="min-h-10 w-24 rounded border px-2" type="number" min="0" max="60" step="0.5" value={mermaOtra} onChange={(e) => setMermaOtra(e.target.value)} />}
        </div></fieldset>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-emerald-50 p-3"><p className="text-sm text-emerald-900">Un pollo</p><p className="text-lg font-semibold tabular-nums">{nf(r.pesoVivo, 2)} lb vivo → {nf(r.pesoProcesado, 2)} lb procesado</p><p className="text-sm text-emerald-900">Pierde {nf(r.mermaLbAve, 2)} lb ({nf(mermaPct)} %)</p></div>
        <div className="rounded-lg bg-emerald-50 p-3"><p className="text-sm text-emerald-900">Todo el lote ({nf(finales, 0)} aves)</p><p className="text-lg font-semibold tabular-nums">{nf(r.lbVivas)} lb vivo</p><p className="text-sm text-emerald-900">{nf(r.lbProcesadas)} lb procesado · merma {nf(r.mermaLbLote)} lb</p></div>
        <div className="rounded-lg bg-gray-50 p-3"><p className="text-sm text-gray-700">Precios con ganancia</p>{r.referencias.map((x) => <p key={x.margen} className="text-sm tabular-nums">{x.margen} %: <strong>{usd(x.vivo)}</strong> vivo · <strong>{usd(x.procesado)}</strong> procesado</p>)}</div>
      </div>
    </div>

    {/* 5. Venta y retorno */}
    <div className="tarjeta space-y-3 p-4 sm:p-6">
      <h2 className="text-lg font-semibold">5. Venta y retorno de inversión</h2>
      <p className="text-sm text-gray-600">Precio mínimo para no perder: <strong>{usd(r.costoLbVivo)}</strong> por lb vivo · <strong>{usd(r.costoLbProcesado)}</strong> por lb procesado.</p>
      <div className="overflow-x-auto"><table className="tabla-movil w-full min-w-[760px] text-left text-sm">
        <thead className="border-b text-gray-600"><tr><th className="py-2">Aves</th><th>Cómo</th><th>Precio por lb</th><th>Libras</th><th>Ingreso</th><th>Costo</th><th>Ganancia</th><th>ROI</th><th></th></tr></thead>
        <tbody>{escenarios.map((e, i) => { const fila = Math.round(num(e.aves)) > 0 ? r.escenarios[i] : undefined; return <tr key={i} className="border-b border-gray-100 tabular-nums">
          <td className="py-2" data-l="Aves"><input className="min-h-10 w-24 rounded border px-2" type="number" min="0" inputMode="numeric" value={e.aves} placeholder={String(r.avesSinVender || finales)} onChange={(ev) => cambiarEsc(i, "aves", ev.target.value)} /></td>
          <td data-l="Cómo"><select className="min-h-10 rounded border px-2" value={e.tipo} onChange={(ev) => cambiarEsc(i, "tipo", ev.target.value)}><option>Vivo</option><option>Procesado</option></select></td>
          <td data-l="Precio por lb"><input className="min-h-10 w-24 rounded border px-2" type="number" min="0" step="0.01" inputMode="decimal" value={e.precio} onChange={(ev) => cambiarEsc(i, "precio", ev.target.value)} /></td>
          <td data-l="Libras">{fila ? `${nf(fila.lb)} lb` : "—"}</td><td data-l="Ingreso">{fila ? usd(fila.ingreso) : "—"}</td><td data-l="Costo">{fila ? usd(fila.costo) : "—"}</td>
          <td data-l="Ganancia" className={fila ? (fila.ganancia >= 0 ? "font-semibold text-emerald-700" : "font-semibold text-red-700") : ""}>{fila ? usd(fila.ganancia) : "—"}</td>
          <td data-l="ROI">{fila ? `${nf(fila.roiPct)} %` : "—"}</td>
          <td data-l="Quitar escenario"><button type="button" className="min-h-10 rounded border px-3" onClick={() => setEscenarios((a) => a.length === 1 ? [{ aves: "", tipo: "Vivo", precio: precioLbVenta.toFixed(2) }] : a.filter((_, j) => j !== i))} aria-label="Quitar escenario">✕</button></td></tr>; })}</tbody>
      </table></div>
      <button type="button" className="min-h-11 rounded-lg border border-emerald-700 px-4 font-semibold text-emerald-800" onClick={() => setEscenarios((a) => [...a, { aves: "", tipo: "Procesado", precio: (r.referencias[1]?.procesado ?? 0).toFixed(2) }])}>+ Agregar escenario</button>
      {r.excedeAves && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-900">Los escenarios suman {nf(r.avesEnEscenarios, 0)} aves y solo esperas {nf(finales, 0)}.</p>}
      {r.avesEnEscenarios > 0 && <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-lg bg-gray-50 p-3"><p className="text-sm text-gray-600">Ingreso total{lote && lote.ingresos ? " (incluye lo ya vendido)" : ""}</p><p className="text-xl font-semibold tabular-nums">{usd(r.ingresoTotal)}</p></div>
        <div className="rounded-lg bg-gray-50 p-3"><p className="text-sm text-gray-600">Ganancia del lote</p><p className={`text-xl font-semibold tabular-nums ${r.gananciaTotal >= 0 ? "text-emerald-700" : "text-red-700"}`}>{usd(r.gananciaTotal)}</p></div>
        <div className="rounded-lg bg-gray-50 p-3"><p className="text-sm text-gray-600">Retorno (ROI)</p><p className="text-xl font-semibold tabular-nums">{nf(r.roiTotalPct)} %</p><p className="text-xs text-gray-500">Ganas {usd(1 + r.roiTotalPct / 100)} por cada $1 invertido</p></div>
        <div className="rounded-lg bg-gray-50 p-3"><p className="text-sm text-gray-600">Aves sin vender</p><p className="text-xl font-semibold tabular-nums">{nf(r.avesSinVender, 0)}</p></div>
      </div>}
      {veredicto && <p className={`rounded-lg border p-3 font-semibold ${veredicto.c}`}>{veredicto.t}{r.avesSinVender > 0 ? ` (sin contar ${nf(r.avesSinVender, 0)} aves que aún no tienen escenario)` : ""}</p>}
    </div>
  </section>;
}
