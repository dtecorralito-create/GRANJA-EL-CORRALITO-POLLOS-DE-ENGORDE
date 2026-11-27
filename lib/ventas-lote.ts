export type VentaSeleccionable = { aves_vendidas: number; ingreso_usd: number };

export function totalVentasSeleccionadas(ventas: VentaSeleccionable[]): number {
  return Math.round(ventas.reduce((total, venta) => total + venta.ingreso_usd, 0) * 100) / 100;
}

export function validarAvesSeleccionadas(ventas: VentaSeleccionable[], avesVivas: number): boolean {
  return Number.isInteger(avesVivas) && ventas.every((venta) => Number.isInteger(venta.aves_vendidas) && venta.aves_vendidas > 0)
    && ventas.reduce((total, venta) => total + venta.aves_vendidas, 0) <= avesVivas;
}
