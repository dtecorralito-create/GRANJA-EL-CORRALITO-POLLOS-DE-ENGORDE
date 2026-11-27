import { LIBRAS_POR_BULTO } from "@/lib/alimento";

export function calcularCompra(cantidad: number, unidad: "lb" | "bulto", costoTotal: number, lbPorBulto = LIBRAS_POR_BULTO) {
  const cantidadLb = cantidad * (unidad === "bulto" ? lbPorBulto : 1);
  return { cantidadLb, costoLb: cantidadLb > 0 ? costoTotal / cantidadLb : null };
}

export function saldoBodega(comprasLb: number[], entregasLb: number[]): number {
  return comprasLb.reduce((suma, lb) => suma + lb, 0) - entregasLb.reduce((suma, lb) => suma + lb, 0);
}
