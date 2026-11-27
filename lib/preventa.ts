import { GRAMOS_POR_LIBRA } from "@/lib/alimento";

export type Pesaje = { peso_lb: number; es_outlier?: boolean };

export function normalizarPeso(valor: number, unidad: "lb" | "g"): number {
  return unidad === "g" ? valor / GRAMOS_POR_LIBRA : valor;
}

export function resumenPreventa(pesajes: Pesaje[], umbralPct = 30) {
  const validos: Pesaje[] = [];
  const clasificados = pesajes.map((pesaje) => {
    const promedio = validos.length ? validos.reduce((suma, item) => suma + item.peso_lb, 0) / validos.length : 0;
    const outlier = pesaje.es_outlier ?? (validos.length >= 5 && promedio > 0 && Math.abs(pesaje.peso_lb - promedio) / promedio * 100 > umbralPct);
    if (!outlier) validos.push(pesaje);
    return { ...pesaje, es_outlier: outlier };
  });
  const total = pesajes.reduce((suma, item) => suma + item.peso_lb, 0);
  const totalValidos = validos.reduce((suma, item) => suma + item.peso_lb, 0);
  return { n: pesajes.length, nValidos: validos.length, outliers: pesajes.length - validos.length, total, totalValidos, promedio: validos.length ? totalValidos / validos.length : 0, clasificados };
}
