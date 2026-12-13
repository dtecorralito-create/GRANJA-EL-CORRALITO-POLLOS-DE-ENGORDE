// Formas de cobrar una venta y su precio promedio por libra.

export type ModoCobro = "libra" | "importe" | "pollo";

export const MODOS_COBRO: { valor: ModoCobro; texto: string }[] = [
  { valor: "libra", texto: "Por libra" },
  { valor: "importe", texto: "Importe total" },
  { valor: "pollo", texto: "Por pollo" },
];

// Total a cobrar y precio promedio por libra según la forma de cobro.
// - libra: total = libras × precio por lb.
// - importe: total = lo que se cobró; precio por lb = total ÷ libras.
// - pollo: total = aves × precio por pollo; precio por lb = total ÷ libras.
export function calcularCobro(modo: ModoCobro, datos: { libras: number; aves: number; precioLb: number; importe: number; precioPollo: number }): { total: number; precioLb: number; importeExacto: number | null } {
  const libras = Number.isFinite(datos.libras) && datos.libras > 0 ? datos.libras : 0;
  if (modo === "importe") {
    const total = Math.round((datos.importe || 0) * 100) / 100;
    return { total, precioLb: libras ? total / libras : 0, importeExacto: total };
  }
  if (modo === "pollo") {
    const total = Math.round((datos.aves || 0) * (datos.precioPollo || 0) * 100) / 100;
    return { total, precioLb: libras ? total / libras : 0, importeExacto: total };
  }
  const total = Math.round(libras * (datos.precioLb || 0) * 100) / 100;
  return { total, precioLb: datos.precioLb || 0, importeExacto: null };
}
