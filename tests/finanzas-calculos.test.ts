import { describe, expect, it } from "vitest";
import { construirKardex, csvKardex, calcularResumenNegocio, resumirKardex } from "@/lib/finanzas-calculos";

describe("finanzas", () => {
  it("ordena movimientos y calcula el saldo acumulado", () => {
    const filas = construirKardex([
      { fecha: "2026-01-02", id_lote: "L1", tipo: "Egreso", categoria: "Gasto", concepto: "Compra", monto: 3 },
      { fecha: "2026-01-01", id_lote: null, tipo: "Ingreso", categoria: "Capital", concepto: "Aporte", monto: 10 },
    ]);
    expect(filas.map((f) => f.saldo)).toEqual([10, 7]);
  });

  it("resume entradas, salidas y saldo final", () => {
    expect(resumirKardex(construirKardex([
      { fecha: "2026-01-01", id_lote: null, tipo: "Ingreso", categoria: "Venta", concepto: "Venta", monto: 15 },
      { fecha: "2026-01-02", id_lote: null, tipo: "Egreso", categoria: "Gasto", concepto: "Gasto", monto: 4 },
    ]))).toEqual({ entradas: 15, salidas: 4, saldo: 11 });
  });

  it("exporta CSV con BOM y separador punto y coma", () => {
    const csv = csvKardex(construirKardex([{ fecha: "2026-01-01", id_lote: null, tipo: "Ingreso", categoria: "Venta", concepto: "Venta", monto: 2 }]));
    expect(csv.startsWith("\uFEFF" )).toBe(true);
    expect(csv).toContain(";\"2.00\";");
  });

  it("calcula el resumen del negocio con utilidades y retiros", () => {
    expect(calcularResumenNegocio(100, 35.5, 10)).toBe(125.5);
  });
});
