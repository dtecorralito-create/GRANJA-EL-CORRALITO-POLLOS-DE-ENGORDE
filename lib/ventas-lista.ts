// Filtros y totales de las listas de ventas (general y por lote).

export const TIPOS_VENTA = ["Todos", "Vivo", "Procesado"] as const;
export const estadosVenta = (admin: boolean) => admin ? ["Todas", "Por autorizar", "Por entregar", "Deben", "Pagadas", "Anuladas"] : ["Todas", "Por entregar", "Anuladas"];

export type VentaFiltrable = { id_lote: string; estado_venta: string; entregado: boolean; tipo_producto?: string | null; aves_vendidas: number; peso_pesado_lb?: number | null; ingreso_usd?: number | null; saldo_usd?: number | null };

export function cumpleEstado(v: VentaFiltrable, estado: string): boolean {
  const anulada = v.estado_venta === "Anulada", saldo = Number(v.saldo_usd ?? 0);
  switch (estado) {
    case "Por autorizar": return v.estado_venta === "Progreso";
    case "Por entregar": return !v.entregado && !anulada;
    case "Deben": return !anulada && saldo > 0;
    case "Pagadas": return !anulada && saldo <= 0;
    case "Anuladas": return anulada;
    default: return true;
  }
}

export function filtrarVentas<T extends VentaFiltrable>(ventas: T[], f: { tipo?: string; lote?: string; estado?: string }): T[] {
  return ventas.filter((v) => (!f.tipo || f.tipo === "Todos" || (v.tipo_producto ?? "Vivo") === f.tipo) && (!f.lote || f.lote === "Todos" || v.id_lote === f.lote) && cumpleEstado(v, f.estado ?? "Todas"));
}

// Las anuladas se ven en la lista, pero nunca suman.
export function totalesVentas(ventas: VentaFiltrable[]) {
  const validas = ventas.filter((v) => v.estado_venta !== "Anulada");
  const s = (f: (v: VentaFiltrable) => unknown) => Math.round(validas.reduce((t, v) => t + (Number(f(v)) || 0), 0) * 100) / 100;
  return { ventas: validas.length, anuladas: ventas.length - validas.length, aves: s((v) => v.aves_vendidas), libras: s((v) => v.peso_pesado_lb), total: s((v) => v.ingreso_usd), saldo: s((v) => v.saldo_usd) };
}
