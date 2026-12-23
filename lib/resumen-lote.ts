import { alimentoFaltantePorAve, calcularCostoLibra, costoPromedioAlimento, librasVivasVendidas } from "@/lib/costo-libra";
import { curvaDeGenetica } from "@/lib/curva-referencia";
import { interpolarReferencia, type FilaCurvaDalim } from "@/lib/dalim-calculos";
import { porcentaje } from "@/lib/ficha-lote";
import { costoPollitoPorAve, tarjetaLote, type Lote, type ParametrosEtapa } from "@/lib/lotes";

export type VentaResumen = { id_lote: string; fecha: string; tipo_producto?: string | null; ingreso_usd: number | null; saldo_usd?: number | null; aves_vendidas: number | null; peso_pesado_lb?: number | null; peso_vivo_ref_lb?: number | null };
export type ExtraResumen = { id_lote: string; fecha: string; total: number | null; pagado: boolean | null };

// Todo lo que se necesita de los lotes, ya filtrado: ventas e ingresos extra AUTORIZADOS. `dinero` es null para el operario.
export type DatosLotes = {
  conteos: { id_lote: string; bajas: number | null; vendidas: number | null }[];
  pesos: { id_lote: string; edad_dias: number; peso_prom_lb: number; fecha: string }[];
  referencias: FilaCurvaDalim[];
  dinero: null | {
    ventas: VentaResumen[];
    extras: ExtraResumen[];
    gastos: { id_lote: string; monto: number | null }[];
    sanidad: { id_lote: string; monto_usd: number | null }[];
    entregas: { id_lote: string; cantidad_lb: number | null; costo_lb: number | null }[];
  };
};

const sumar = <T,>(filas: T[], valor: (f: T) => unknown) => filas.reduce((s, f) => s + (Number(valor(f)) || 0), 0);
const centavos = (n: number) => Math.round(n * 100) / 100;

export const fechaCorta = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("es-SV", { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric" });
export const etiquetaGalpon = (galpon: string | null | undefined) => !galpon ? "Galpón sin asignar" : /^galp/i.test(galpon) ? galpon : `Galpón ${galpon}`;

export function resumirLote(lote: Lote, hoy: string, datos: DatosLotes, parametros: ParametrosEtapa = {}) {
  const id = lote.id_lote;
  const delLote = <T extends { id_lote: string }>(filas: T[]) => filas.filter((f) => f.id_lote === id);
  const conteo = datos.conteos.find((f) => f.id_lote === id);
  const vendidas = Number(conteo?.vendidas ?? 0);
  const t = tarjetaLote(lote, hoy, { bajas: Number(conteo?.bajas ?? 0), vendidas }, parametros);
  const curva = curvaDeGenetica(datos.referencias, lote.genetica);
  const refHoy = interpolarReferencia(datos.referencias, lote.genetica, t.dia);
  const refFin = interpolarReferencia(datos.referencias, lote.genetica, t.diasObjetivo);
  const ultimo = delLote(datos.pesos).sort((a, b) => a.edad_dias - b.edad_dias).at(-1);
  const pesoFin = refFin?.peso_lb == null ? null : Number(refFin.peso_lb);
  // El costo al cierre no estima más allá de la curva: usa el día objetivo o, si la curva es más corta, su último día.
  const pesoCosto = curva.find((f) => Number(f.edad_dias) === t.diasObjetivo)?.peso_lb ?? curva.at(-1)?.peso_lb ?? null;

  let dinero = null;
  if (datos.dinero) {
    const ventas = delLote(datos.dinero.ventas), entregas = delLote(datos.dinero.entregas);
    const costo = calcularCostoLibra({
      costoPollitos: Number(lote.costo_pollito_total ?? 0),
      costoAlimento: sumar(entregas, (e) => Number(e.costo_lb ?? 0) * Number(e.cantidad_lb ?? 0)),
      costoGastos: sumar(delLote(datos.dinero.gastos), (g) => g.monto),
      costoSanidad: sumar(delLote(datos.dinero.sanidad), (s) => s.monto_usd),
      avesVivas: t.avesVivas,
      pesoActualLb: ultimo ? Number(ultimo.peso_prom_lb) : null,
      pesoSacrificioLb: pesoCosto == null ? null : Number(pesoCosto),
      alimentoFaltanteLbPorAve: alimentoFaltantePorAve(curva, t.dia, t.diasObjetivo),
      costoAlimentoLb: costoPromedioAlimento(entregas.map((e) => ({ cantidad_lb: Number(e.cantidad_lb ?? 0), costo_lb: e.costo_lb == null ? null : Number(e.costo_lb) }))),
      librasVendidasLb: librasVivasVendidas(ventas),
      avesVendidas: sumar(ventas, (v) => v.aves_vendidas),
    });
    const extras = delLote(datos.dinero.extras);
    const ingresos = centavos(sumar(ventas, (v) => v.ingreso_usd) + sumar(extras, (e) => e.total));
    dinero = {
      invertido: costo.invertido,
      ingresos,
      balance: centavos(ingresos - costo.invertido),
      porCobrar: centavos(sumar(ventas, (v) => v.saldo_usd) + sumar(extras.filter((e) => !e.pagado), (e) => e.total)),
      costoLbHoy: costo.costoLbHoy,
      costoLbCierre: costo.costoLbCierre,
      costoPollito: costoPollitoPorAve(Number(lote.costo_pollito_total ?? 0), lote.aves_iniciales),
    };
  }
  return {
    ...t,
    vendidas,
    mortalidadPct: porcentaje(t.bajas, t.avesIniciales),
    viabilidadPct: porcentaje(t.avesIniciales - t.bajas, t.avesIniciales),
    ultimoPeso: ultimo ? { lb: Number(ultimo.peso_prom_lb), dia: ultimo.edad_dias, fecha: ultimo.fecha } : null,
    comidaHoyLb: refHoy?.consumo_dia_lb == null ? null : Number(refHoy.consumo_dia_lb) * t.avesVivas,
    pesoHoyLb: refHoy?.peso_lb == null ? null : Number(refHoy.peso_lb),
    pesoSacrificioLb: pesoFin,
    librasSacrificio: pesoFin == null ? null : pesoFin * t.avesVivas,
    dinero,
  };
}
export type ResumenLote = ReturnType<typeof resumirLote>;

// ---- Gráfica de ventas del Inicio ----
const masUnDia = (iso: string) => new Date(Date.parse(`${iso}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);

export function serieVentas(ventas: VentaResumen[], extras: ExtraResumen[], hoy: string) {
  const filas = [
    ...ventas.map((v) => ({ id: v.id_lote, fecha: v.fecha.slice(0, 10), monto: Number(v.ingreso_usd ?? 0) })),
    ...extras.map((e) => ({ id: e.id_lote, fecha: e.fecha.slice(0, 10), monto: Number(e.total ?? 0) })),
  ];
  if (!filas.length) return [];
  const fechas = filas.map((f) => f.fecha).sort();
  const fin = fechas.at(-1)! > hoy ? fechas.at(-1)! : hoy;
  const serie: { fecha: string; total: number; acumulado: number; porLote: Record<string, number> }[] = [];
  let acumulado = 0;
  // Tope de 400 días por si una fecha se registró mal.
  for (let fecha = fechas[0], i = 0; fecha <= fin && i < 400; fecha = masUnDia(fecha), i += 1) {
    const porLote: Record<string, number> = {};
    for (const f of filas) if (f.fecha === fecha) porLote[f.id] = centavos((porLote[f.id] ?? 0) + f.monto);
    const total = centavos(Object.values(porLote).reduce((s, n) => s + n, 0));
    acumulado = centavos(acumulado + total);
    serie.push({ fecha, total, acumulado, porLote });
  }
  return serie;
}

export function ventasPorTipo(ventas: VentaResumen[], extras: ExtraResumen[]) {
  const vivo = ventas.filter((v) => v.tipo_producto !== "Procesado"), procesado = ventas.filter((v) => v.tipo_producto === "Procesado");
  return [
    { tipo: "Vivo", monto: centavos(sumar(vivo, (v) => v.ingreso_usd)), aves: sumar(vivo, (v) => v.aves_vendidas) as number | null },
    { tipo: "Procesado", monto: centavos(sumar(procesado, (v) => v.ingreso_usd)), aves: sumar(procesado, (v) => v.aves_vendidas) as number | null },
    { tipo: "Ingresos extra", monto: centavos(sumar(extras, (e) => e.total)), aves: null },
  ].filter((f) => f.monto > 0);
}

// Cambio de la última semana con ventas contra la anterior con ventas (lunes a domingo).
export function cambioSemanal(serie: { fecha: string; total: number }[]) {
  const semanas = new Map<string, number>();
  for (const { fecha, total } of serie) {
    if (!total) continue;
    const d = new Date(`${fecha}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const lunes = d.toISOString().slice(0, 10);
    semanas.set(lunes, (semanas.get(lunes) ?? 0) + total);
  }
  const [anterior, actual] = [...semanas].sort(([a], [b]) => a.localeCompare(b)).slice(-2).map(([, n]) => n);
  return actual !== undefined && anterior > 0 ? ((actual - anterior) / anterior) * 100 : null;
}

// ---- Pendiente hoy ----
export type Pendiente = { id: string; tipo: "sacrificio" | "diario" | "peso" | "autorizar" | "ingreso" | "entregar"; titulo: string; detalle: string; href: string };

export function pendientesHoy(d: {
  hoy: string;
  lotes: { id: string; galpon: string | null; faltan: number; ultimoPeso: string | null }[];
  diariosHoy: string[];
  porAutorizar: { id_lote: string; monto: number }[];
  extrasPorAutorizar: { id_lote: string; monto: number }[];
  porEntregar: number;
}): Pendiente[] {
  const lista: Pendiente[] = [];
  const dias = (iso: string) => Math.round((Date.parse(`${d.hoy}T00:00:00Z`) - Date.parse(`${iso.slice(0, 10)}T00:00:00Z`)) / 86400000);
  const varios = (n: number, uno: string, muchos: string) => `${n} ${n === 1 ? uno : muchos}`;
  const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  for (const l of d.lotes) {
    const base = `/lotes/${encodeURIComponent(l.id)}`, detalle = `${etiquetaGalpon(l.galpon)}, ${l.id}`;
    if (l.faltan <= 3) lista.push({ id: `sacrificio-${l.id}`, tipo: "sacrificio", titulo: l.faltan <= 0 ? "El lote llegó a su día de sacrificio" : `Sacrificio en ${varios(l.faltan, "día", "días")}`, detalle, href: base });
    if (!d.diariosHoy.includes(l.id)) lista.push({ id: `diario-${l.id}`, tipo: "diario", titulo: "Falta el alimento de hoy", detalle, href: `${base}/control/diario` });
    const sinPesar = l.ultimoPeso ? dias(l.ultimoPeso) : null;
    if (sinPesar === null || sinPesar >= 7) lista.push({ id: `peso-${l.id}`, tipo: "peso", titulo: sinPesar === null ? "Falta el primer peso" : `Toca pesar: último peso hace ${sinPesar} días`, detalle, href: `${base}/control/pesos` });
  }
  const suma = (f: { monto: number }[]) => f.reduce((s, x) => s + x.monto, 0);
  if (d.porAutorizar.length) lista.push({ id: "autorizar", tipo: "autorizar", titulo: `${varios(d.porAutorizar.length, "venta", "ventas")} por autorizar`, detalle: `Total ${usd(suma(d.porAutorizar))}`, href: `/ventas?filtro=${encodeURIComponent("Por autorizar")}` });
  for (const id of new Set(d.extrasPorAutorizar.map((e) => e.id_lote))) {
    const filas = d.extrasPorAutorizar.filter((e) => e.id_lote === id);
    lista.push({ id: `ingreso-${id}`, tipo: "ingreso", titulo: `${varios(filas.length, "ingreso extra", "ingresos extra")} por autorizar`, detalle: `Total ${usd(suma(filas))}, ${id}`, href: `/lotes/${encodeURIComponent(id)}/ingresos` });
  }
  if (d.porEntregar) lista.push({ id: "entregar", tipo: "entregar", titulo: `${varios(d.porEntregar, "venta", "ventas")} por entregar`, detalle: "Márcalas cuando el cliente las reciba", href: `/ventas?filtro=${encodeURIComponent("Por entregar")}` });
  return lista;
}
