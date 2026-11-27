export const GRAMOS_POR_LIBRA_VENTA = 453.59237;

export function pesoEnLibras(valor: number, unidad: "lb" | "g"): number {
  return unidad === "g" ? valor / GRAMOS_POR_LIBRA_VENTA : valor;
}

export function subtotalVenta(pesoLb: number, precioLb: number): number {
  return Math.round((pesoLb * precioLb + Number.EPSILON) * 100) / 100;
}

export function calcularMermaVenta(pesoVivoLb: number, pesoEntregadoLb: number, umbralVerde = 4, umbralRojo = 6) {
  if (!Number.isFinite(pesoVivoLb) || pesoVivoLb <= 0) return null;
  const mermaLb = pesoVivoLb - pesoEntregadoLb;
  const mermaPct = mermaLb / pesoVivoLb * 100;
  return { mermaLb, mermaG: mermaLb * GRAMOS_POR_LIBRA_VENTA, mermaPct, rendimientoPct: pesoEntregadoLb / pesoVivoLb * 100, semaforo: mermaPct <= umbralVerde ? "verde" as const : mermaPct <= umbralRojo ? "amarillo" as const : "rojo" as const };
}
