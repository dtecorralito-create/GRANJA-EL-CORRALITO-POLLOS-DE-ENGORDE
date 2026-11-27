import { describe, expect, it } from "vitest";
import { lineasTicket } from "@/lib/ticket-venta";

describe("lineasTicket", () => {
  it("suma 6 y 9 lb y conserva el total y el saldo", () => {
    const lineas = lineasTicket({ numero: "V-1", fecha: "27/11/2026", cliente: "", lote: "L-1", aves: 2, pesosAve: [6, 9], pesoLb: 15, precioLb: 2, total: 30, formaPago: "Efectivo", abonado: 10, saldo: 20 });
    expect(lineas.find((linea) => linea.etiqueta === "Peso total")?.valor).toContain("15.00 lb");
    expect(lineas.find((linea) => linea.etiqueta === "TOTAL")?.valor).toBe("$30.00");
    expect(lineas.find((linea) => linea.etiqueta === "Estado")?.valor).toBe("Debe");
  });
});
