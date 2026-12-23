import Link from "next/link";
import type { ReactNode } from "react";
import { BotonRegistrar } from "@/components/layout/BotonRegistrar";
import { BarraProgresoEtapas } from "@/components/ui";
import { etapas, type Lote, type ParametrosEtapa } from "@/lib/lotes";
import { etiquetaGalpon, fechaCorta, type ResumenLote } from "@/lib/resumen-lote";

export type Dato = [etiqueta: string, valor: ReactNode, extra?: ReactNode];

const num = (n: number, d = 2) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (n: number | null) => n == null ? "—" : `${n < 0 ? "−" : ""}$${num(Math.abs(n))}`;
const libras = (n: number | null) => n == null ? "Sin curva" : `${num(n)} lb`;
const gramos = (n: number | null) => n == null ? undefined : `${num(n * 453.59237, 0)} g`;

export function GrupoDatos({ titulo, datos }: { titulo: string; datos: Dato[] }) {
  return <section className="border-t border-gray-200 pt-3"><h3 className="mb-2 text-sm font-bold text-gray-900">{titulo}</h3>
    <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">{datos.map(([etiqueta, valor, extra]) => <div key={etiqueta} className="min-w-0"><dt className="text-sm leading-snug text-gray-600">{etiqueta}</dt><dd className="m-0 font-bold tabular-nums text-gray-900 [overflow-wrap:anywhere]">{valor}{extra && <> <span className="text-sm font-normal text-gray-600">{extra}</span></>}</dd></div>)}</dl>
  </section>;
}

export function datosAlimentoPeso(r: ResumenLote, cerrado: boolean): Dato[] {
  return [
    ...(cerrado ? [] : [["Comida de hoy", libras(r.comidaHoyLb)] as Dato]),
    ["Último peso", r.ultimoPeso ? `${num(r.ultimoPeso.lb)} lb` : "Sin pesar", r.ultimoPeso ? `día ${r.ultimoPeso.dia}` : undefined],
    [cerrado ? "Peso esperado al cierre" : "Peso esperado hoy", libras(r.pesoHoyLb), gramos(r.pesoHoyLb)],
    ["Esperado al sacrificio, por ave", libras(r.pesoSacrificioLb), gramos(r.pesoSacrificioLb)],
    ...(cerrado ? [] : [["Libras esperadas al sacrificio", libras(r.librasSacrificio)] as Dato]),
  ];
}

export function TarjetaLote({ lote, resumen: r, parametros, limites }: { lote: Lote; resumen: ResumenLote; parametros: ParametrosEtapa; limites: { verde: number; rojo: number } }) {
  const cerrado = lote.estado === "Cerrado";
  const href = `/lotes/${encodeURIComponent(lote.id_lote)}`;
  const nivel = r.mortalidadPct <= limites.verde ? "bien" : r.mortalidadPct <= limites.rojo ? "atención" : "mal";
  const plazo = cerrado ? `Cerrado${lote.fecha_cierre ? ` el ${fechaCorta(lote.fecha_cierre)}` : ""}` : r.dia === r.diasObjetivo ? "Día de sacrificio: hoy" : r.dia > r.diasObjetivo ? `Pasado ${r.dia - r.diasObjetivo} días` : `Faltan ${r.faltan} días`;
  return <article className="tarjeta flex flex-col gap-3">
    <header className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0"><h3 className="m-0 text-lg font-bold leading-tight [overflow-wrap:anywhere]"><Link href={href} className="text-gray-900 no-underline">{lote.id_lote}</Link></h3><p className="m-0 text-sm text-gray-600">{etiquetaGalpon(lote.galpon)}, {lote.genetica}, {lote.estado.toLowerCase()}</p></div>
      <span className={`semaforo semaforo-${nivel}`}><b aria-hidden="true">{nivel === "bien" ? "✓" : "!"}</b> Mortalidad {num(r.mortalidadPct, 1)} %</span>
    </header>
    <div><p className="m-0 flex flex-wrap justify-between gap-x-3"><strong className="tabular-nums text-gray-900">Día {r.dia} de {r.diasObjetivo}</strong><span className="text-gray-600">{r.etapa}. {plazo}</span></p>
      <BarraProgresoEtapas tramos={etapas(r.diasObjetivo, parametros)} dia={r.dia} diasObjetivo={r.diasObjetivo} /></div>
    <GrupoDatos titulo="Aves" datos={[
      ["Vivas de iniciales", `${r.avesVivas.toLocaleString("en-US")} / ${r.avesIniciales.toLocaleString("en-US")}`],
      ["Bajas", r.bajas.toLocaleString("en-US"), `${num(r.mortalidadPct, 1)} %`],
      ["Vendidas", r.vendidas.toLocaleString("en-US")],
    ]} />
    <GrupoDatos titulo="Alimento y peso" datos={datosAlimentoPeso(r, cerrado)} />
    {r.dinero && <GrupoDatos titulo="Dinero" datos={[
      ["Invertido", usd(r.dinero.invertido)],
      ["Ingresos", usd(r.dinero.ingresos), r.dinero.porCobrar > 0 ? `${usd(r.dinero.porCobrar)} por cobrar` : undefined],
      ["Balance", usd(r.dinero.balance)],
      ["Costo por libra hoy", usd(r.dinero.costoLbHoy)],
      ...(cerrado ? [] : [["Costo por libra al cierre", usd(r.dinero.costoLbCierre)] as Dato]),
      ["Costo por pollito", usd(r.dinero.costoPollito)],
    ]} />}
    <GrupoDatos titulo="Fechas" datos={[
      ["Ingreso", fechaCorta(lote.fecha_ingreso)],
      ["Sacrificio estimado", fechaCorta(r.fechaSacrificio)],
      ...(cerrado ? [] : [["Siguiente etapa", r.siguienteEtapa ? `${r.siguienteEtapa.etapa} en ${r.siguienteEtapa.enDias} ${r.siguienteEtapa.enDias === 1 ? "día" : "días"}` : "Etapa final"] as Dato]),
    ]} />
    <div className="mt-auto flex flex-wrap gap-2.5 pt-2">
      {!cerrado && <BotonRegistrar lote={lote.id_lote} />}
      <Link className="boton boton-secundario flex-1" href={href}>Abrir lote</Link>
    </div>
  </article>;
}
