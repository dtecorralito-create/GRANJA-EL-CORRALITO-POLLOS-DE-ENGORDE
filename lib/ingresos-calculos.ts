export const TIPOS_INGRESO_EXTRA = ["Menudencia", "Gallinaza", "Otros"] as const;
export type IngresoExtra = { total: number; pagado: boolean };

export function calcularTotalIngreso(cantidad: number, precioUnitario: number, totalManual = 0): number {
  const total = totalManual > 0 ? totalManual : cantidad * precioUnitario;
  return Math.round((total + Number.EPSILON) * 100) / 100;
}

export function resumirIngresosExtra(ingresos: IngresoExtra[]) {
  return ingresos.reduce((resumen, ingreso) => {
    const total = Math.round((resumen.total + ingreso.total + Number.EPSILON) * 100) / 100;
    const porCobrar = ingreso.pagado ? resumen.porCobrar : Math.round((resumen.porCobrar + ingreso.total + Number.EPSILON) * 100) / 100;
    return { total, porCobrar };
  }, { total: 0, porCobrar: 0 });
}
