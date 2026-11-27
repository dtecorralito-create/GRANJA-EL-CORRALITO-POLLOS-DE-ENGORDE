export function seccionLoteDesdeRuta(ruta: string): string {
  if (ruta.includes("/ventas")) return "Ventas";
  if (ruta.includes("/gastos")) return "Gastos";
  if (ruta.includes("/ingresos")) return "Ingresos";
  if (ruta.includes("/control")) return "Control";
  return "Gesti?n";
}
