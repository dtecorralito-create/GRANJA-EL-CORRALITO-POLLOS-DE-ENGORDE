export type CriterioReparto = "aves_vivas" | "partes_iguales";
export type LoteReparto = { id_lote: string; aves_vivas: number };
export type ParteGasto = { id_lote: string; monto: number; porcentaje: number };

export function redondearCentavos(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

export function repartirGasto(total: number, lotes: LoteReparto[], criterio: CriterioReparto = "aves_vivas"): ParteGasto[] {
  if (!Number.isFinite(total) || total <= 0 || lotes.length === 0) return [];
  const pesos = lotes.map((lote) => criterio === "aves_vivas" ? Math.max(0, lote.aves_vivas) : 1);
  const suma = pesos.reduce((acum, peso) => acum + peso, 0);
  if (suma <= 0) return [];
  let acumulado = 0;
  return lotes.map((lote, indice) => {
    const proporcion = pesos[indice] / suma;
    const monto = indice === lotes.length - 1 ? redondearCentavos(total - acumulado) : redondearCentavos(total * proporcion);
    acumulado = redondearCentavos(acumulado + monto);
    return { id_lote: lote.id_lote, monto, porcentaje: proporcion * 100 };
  });
}

export function calcularTotalGasto(cantidad: number, precio: number, totalManual: number): number {
  return redondearCentavos(totalManual > 0 ? totalManual : cantidad * precio);
}

export function agruparEgresosPorCategoria(filas: { categoria: string; monto: number }[]): { categoria: string; monto: number; porcentaje: number }[] {
  const grupos = new Map<string, number>();
  for (const fila of filas) grupos.set(fila.categoria || "Otros", (grupos.get(fila.categoria || "Otros") ?? 0) + fila.monto);
  const total = [...grupos.values()].reduce((suma, monto) => suma + monto, 0);
  return [...grupos].map(([categoria, monto]) => ({ categoria, monto: redondearCentavos(monto), porcentaje: total ? monto / total * 100 : 0 })).sort((a, b) => b.monto - a.monto);
}

