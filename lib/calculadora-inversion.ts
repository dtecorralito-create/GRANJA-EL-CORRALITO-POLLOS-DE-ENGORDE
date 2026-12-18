// Calculadora de inversión (superadministrador): alimento por etapa, inversión total, merma y retorno por escenarios.
import { etapas, type Etapa, type ParametrosEtapa } from "@/lib/lotes";

export type FilaCurvaInv = { edad_dias: number; consumo_dia_lb: number | null; peso_lb: number | null };
export type AlimentoEtapa = { etapa: Etapa; desde: number; hasta: number; lbPorAve: number; lb: number };
export type CompraEtapa = { etapa: string; tipo: string; lb: number; precioLb: number };
export type ResultadoCompra = CompraEtapa & { stockUsadoLb: number; comprarLb: number; bultos: number; costoConsumo: number; costoCompra: number };
export type Escenario = { aves: number; tipo: "Vivo" | "Procesado"; precioLb: number };

const r2 = (x: number) => Math.round(x * 100) / 100;
const pos = (x: number) => (Number.isFinite(x) && x > 0 ? x : 0);
const DIV = (a: number, b: number) => (b ? a / b : 0);

// Aves promedio en un periodo con mortalidad repartida de forma pareja.
export function avesPromedio(avesInicio: number, mortalidadPct: number) {
  return pos(avesInicio) * (1 - Math.min(100, pos(mortalidadPct)) / 200);
}
export function avesFinales(avesInicio: number, mortalidadPct: number) {
  return Math.round(pos(avesInicio) * (1 - Math.min(100, pos(mortalidadPct)) / 100));
}

// Libras de alimento por etapa entre dos días (inclusive), según la curva de consumo por ave.
export function alimentoPorEtapa(curva: FilaCurvaInv[], diaDesde: number, diaSacrificio: number, aves: number, params: ParametrosEtapa = {}): AlimentoEtapa[] {
  const consumo = (dia: number) => Number(curva.find((f) => Number(f.edad_dias) === dia)?.consumo_dia_lb ?? 0);
  return etapas(diaSacrificio, params).map((e) => {
    const desde = Math.max(e.desde, diaDesde);
    const hasta = Math.min(e.hasta, diaSacrificio);
    let lbPorAve = 0;
    for (let d = desde; d <= hasta; d += 1) lbPorAve += consumo(d);
    return { etapa: e.etapa, desde, hasta, lbPorAve, lb: lbPorAve * pos(aves) };
  }).filter((e) => e.hasta >= e.desde);
}

// Reparte lo que hay en bodega por tipo y calcula lo que falta comprar (en bultos) y su costo.
export function planCompras(filas: CompraEtapa[], stockPorTipo: Record<string, number>, bultoLb: number): ResultadoCompra[] {
  const stock = { ...stockPorTipo };
  return filas.map((f) => {
    const lb = pos(f.lb);
    const disponible = pos(stock[f.tipo] ?? 0);
    const stockUsadoLb = Math.min(disponible, lb);
    stock[f.tipo] = disponible - stockUsadoLb;
    const comprarLb = lb - stockUsadoLb;
    const bultos = bultoLb > 0 ? Math.ceil(comprarLb / bultoLb - 1e-9) : 0;
    return { ...f, lb, stockUsadoLb, comprarLb, bultos, costoConsumo: r2(lb * pos(f.precioLb)), costoCompra: r2(bultos * bultoLb * pos(f.precioLb)) };
  });
}

export function calcularInversion(d: {
  yaInvertido: number; // gastado real del lote (0 en cálculo libre)
  costoPollitos: number; // solo cálculo libre
  alimento: ResultadoCompra[];
  otros: { concepto: string; monto: number }[];
  avesFinales: number;
  pesoVivoAveLb: number;
  mermaPct: number;
  avesVendidasPrevias: number;
  lbVendidasPrevias: number;
  ingresosPrevios: number;
  escenarios: Escenario[];
  margenes?: number[];
}) {
  const alimentoFuturo = d.alimento.reduce((s, a) => s + a.costoConsumo, 0);
  const otrosFuturo = d.otros.reduce((s, o) => s + pos(o.monto), 0);
  const porInvertir = r2(pos(d.costoPollitos) + alimentoFuturo + otrosFuturo);
  const inversionTotal = r2(pos(d.yaInvertido) + porInvertir);
  const efectivoCompra = r2(pos(d.costoPollitos) + d.alimento.reduce((s, a) => s + a.costoCompra, 0) + otrosFuturo);

  const merma = Math.min(60, pos(d.mermaPct));
  const pesoVivo = pos(d.pesoVivoAveLb);
  const pesoProcesado = pesoVivo * (1 - merma / 100);
  const lbVivas = pesoVivo * pos(d.avesFinales);
  const lbTotalesVivo = lbVivas + pos(d.lbVendidasPrevias);
  const costoLbVivo = DIV(inversionTotal, lbTotalesVivo);
  const costoLbProcesado = DIV(costoLbVivo, 1 - merma / 100);
  const avesTotales = pos(d.avesFinales) + pos(d.avesVendidasPrevias);
  const costoAve = DIV(inversionTotal, avesTotales);

  const referencias = (d.margenes ?? [20, 30, 40]).map((m) => ({ margen: m, vivo: r2(costoLbVivo * (1 + m / 100)), procesado: r2(costoLbProcesado * (1 + m / 100)) }));

  // Una fila por escenario (en el mismo orden); las de 0 aves dan 0.
  const escenarios = d.escenarios.map((e) => {
    const lbAve = e.tipo === "Procesado" ? pesoProcesado : pesoVivo;
    const lb = lbAve * e.aves;
    const ingreso = r2(lb * pos(e.precioLb));
    const costo = r2(costoAve * e.aves);
    const ganancia = r2(ingreso - costo);
    const minimo = e.tipo === "Procesado" ? costoLbProcesado : costoLbVivo;
    return { ...e, lb: r2(lb), ingreso, costo, ganancia, roiPct: r2(DIV(ganancia, costo) * 100), precioMinimo: r2(minimo), conviene: pos(e.precioLb) >= minimo };
  });
  const avesEnEscenarios = escenarios.reduce((s, e) => s + e.aves, 0);
  const ingresoEscenarios = escenarios.reduce((s, e) => s + e.ingreso, 0);
  const ingresoTotal = r2(pos(d.ingresosPrevios) + ingresoEscenarios);
  const gananciaTotal = r2(ingresoTotal - inversionTotal);

  return {
    porInvertir, inversionTotal, efectivoCompra, alimentoFuturo: r2(alimentoFuturo), otrosFuturo: r2(otrosFuturo),
    pesoVivo: r2(pesoVivo), pesoProcesado: r2(pesoProcesado), mermaLbAve: r2(pesoVivo - pesoProcesado),
    lbVivas: r2(lbVivas), lbProcesadas: r2(lbVivas * (1 - merma / 100)), mermaLbLote: r2(lbVivas * merma / 100),
    costoLbVivo: r2(costoLbVivo), costoLbProcesado: r2(costoLbProcesado), costoAve: r2(costoAve), referencias,
    escenarios, avesEnEscenarios, avesSinVender: Math.max(0, pos(d.avesFinales) - avesEnEscenarios), excedeAves: avesEnEscenarios > pos(d.avesFinales),
    ingresoTotal, gananciaTotal, roiTotalPct: r2(DIV(gananciaTotal, inversionTotal) * 100),
  };
}
