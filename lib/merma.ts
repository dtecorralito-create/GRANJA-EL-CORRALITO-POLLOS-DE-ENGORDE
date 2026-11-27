import { GRAMOS_POR_LIBRA } from "@/lib/alimento";

export function calcularMerma(pesoVivoLb: number, pesoEntregadoLb: number, precioLb: number, real: boolean, verdePct = 4, rojoPct = 6) {
  if (!real || pesoVivoLb <= 0) return { real: false, mermaLb: null, mermaPct: null, mermaG: null, rendimientoPct: null, valorMerma: null, semaforo: null as "verde" | "amarillo" | "rojo" | null };
  const mermaLb = pesoVivoLb - pesoEntregadoLb;
  const mermaPct = mermaLb / pesoVivoLb * 100;
  return { real: true, mermaLb, mermaPct, mermaG: mermaLb * GRAMOS_POR_LIBRA, rendimientoPct: pesoEntregadoLb / pesoVivoLb * 100, valorMerma: mermaLb * precioLb, semaforo: mermaPct <= verdePct ? "verde" as const : mermaPct <= rojoPct ? "amarillo" as const : "rojo" as const };
}
