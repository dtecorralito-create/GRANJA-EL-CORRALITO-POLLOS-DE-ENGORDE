import { describe, expect, it } from "vitest";
import { estadoPago, gramosALibras, pesoTotalLibras, saldoVenta, totalVenta, validarVenta } from "@/lib/ventas";

describe("cálculos de ventas", () => {
  it("suma los pesos individuales de 6 y 9 lb y calcula el total", () => {
    const peso = pesoTotalLibras([6, 9], "lb");
    expect(peso).toBe(15);
    expect(totalVenta(peso, 2)).toBe(30);
  });
  it("convierte gramos a libras", () => { expect(gramosALibras(453.59237)).toBe(1); });
  it("calcula saldo y deuda", () => { expect(saldoVenta(30, [10, 5])).toBe(15); expect(estadoPago(30, [10, 5])).toBe("Debe"); });
  it("marca pagada cuando los abonos cubren el total", () => { expect(estadoPago(30, [30])).toBe("Pagada"); });
  it("rechaza una venta sin aves", () => { expect(validarVenta(0, 1, 1)).toContain("ave"); });
  it("rechaza una venta sin peso", () => { expect(validarVenta(1, 0, 1)).toContain("peso"); });
  it("rechaza una venta sin precio", () => { expect(validarVenta(1, 1, 0)).toContain("precio"); });
  it("acepta aves, peso y precio válidos", () => { expect(validarVenta(1, 1, 1)).toBeNull(); });
});
