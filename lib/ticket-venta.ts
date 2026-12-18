export type LineaTicket = { etiqueta: string; valor: string };

export type DatosTicket = {
  numero: string;
  fecha: string;
  cliente: string;
  lote: string;
  aves: number;
  pesosAve: number[];
  pesoLb: number;
  precioLb: number;
  total: number;
  envio?: number;
  formaPago: string;
  abonado: number;
  saldo: number;
};

export function lineasTicket(datos: DatosTicket): LineaTicket[] {
  return [
    { etiqueta: "N.º de venta", valor: datos.numero },
    { etiqueta: "Fecha", valor: datos.fecha },
    { etiqueta: "Cliente", valor: datos.cliente || "Consumidor final" },
    { etiqueta: "Lote", valor: datos.lote },
    { etiqueta: "Aves", valor: String(datos.aves) },
    ...datos.pesosAve.map((peso, indice) => ({ etiqueta: `Ave ${indice + 1}`, valor: `${peso.toFixed(2)} lb` })),
    { etiqueta: "Peso total", valor: `${datos.pesoLb.toFixed(2)} lb · ${(datos.pesoLb * 0.45359237).toFixed(2)} kg` },
    { etiqueta: "Precio por lb", valor: `$${datos.precioLb.toFixed(2)}` },
    ...(datos.envio ? [{ etiqueta: "Pollo", valor: `$${(datos.total - datos.envio).toFixed(2)}` }, { etiqueta: "Envío", valor: `$${datos.envio.toFixed(2)}` }] : []),
    { etiqueta: "TOTAL", valor: `$${datos.total.toFixed(2)}` },
    { etiqueta: "Forma de pago", valor: datos.formaPago || "—" },
    { etiqueta: "Abonos", valor: `$${datos.abonado.toFixed(2)}` },
    { etiqueta: "SALDO", valor: `$${datos.saldo.toFixed(2)}` },
    { etiqueta: "Estado", valor: datos.saldo <= 0 ? "Pagado" : "Debe" },
  ];
}
