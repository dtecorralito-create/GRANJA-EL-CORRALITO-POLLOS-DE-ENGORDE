import { describe, expect, it } from "vitest";
import { calcularCobro } from "@/lib/venta-cobro";

const base = { libras: 63.4, aves: 10, precioLb: 1.1, importe: 75, precioPollo: 7.5 };

describe("formas de cobro de una venta", () => {
  it("por libra: libras × precio", () => {
    expect(calcularCobro("libra", { ...base, libras: 15 })).toEqual({ total: 16.5, precioLb: 1.1, importeExacto: null });
  });
  it("importe total: el precio por libra es el promedio", () => {
    const r = calcularCobro("importe", base);
    expect(r.total).toBe(75);
    expect(r.precioLb).toBeCloseTo(1.183, 3);
    expect(r.importeExacto).toBe(75);
  });
  it("por pollo: aves × precio por pollo", () => {
    const r = calcularCobro("pollo", base);
    expect(r.total).toBe(75);
    expect(r.precioLb).toBeCloseTo(1.183, 3);
  });
  it("sin libras no divide entre cero", () => {
    expect(calcularCobro("importe", { ...base, libras: 0 }).precioLb).toBe(0);
  });
});
