export const LIBRAS_POR_LIBRA = 1;
export const GRAMOS_POR_LIBRA = 453.59237;
export const CATEGORIAS_GASTO = ["Alimento", "Pollitos", "Bebederos", "Comederos", "Vitaminas y medicinas", "Sanidad/Vacunas", "Mano de obra", "Cama / Viruta", "Energía eléctrica", "Agua", "Gas / Calefacción", "Transporte", "Mantenimiento", "Otros"] as const;

export function gramosALibras(gramos: number): number {
  return gramos / GRAMOS_POR_LIBRA;
}

export function pesoTotalLibras(pesos: number[], unidad: "lb" | "g"): number {
  return pesos.reduce((total, peso) => total + (unidad === "g" ? gramosALibras(peso) : peso), 0);
}

export function totalVenta(pesoLb: number, precioLb: number): number {
  return Math.round((pesoLb * precioLb + Number.EPSILON) * 100) / 100;
}

export function saldoVenta(ingreso: number, pagos: number[]): number {
  return Math.max(0, Math.round((ingreso - pagos.reduce((a, b) => a + b, 0) + Number.EPSILON) * 100) / 100);
}

export function estadoPago(ingreso: number, pagos: number[]): "Debe" | "Pagada" {
  return saldoVenta(ingreso, pagos) === 0 ? "Pagada" : "Debe";
}

export function validarVenta(aves: number, peso: number, precio: number): string | null {
  if (!Number.isInteger(aves) || aves < 1) return "Ingrese al menos un ave.";
  if (!Number.isFinite(peso) || peso <= 0) return "Ingrese un peso mayor que cero.";
  if (!Number.isFinite(precio) || precio <= 0) return "Ingrese un precio por libra mayor que cero.";
  return null;
}
