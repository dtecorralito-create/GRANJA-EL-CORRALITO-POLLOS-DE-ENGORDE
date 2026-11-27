import { describe, expect, it } from "vitest";
import { calcularMermaVenta, pesoEnLibras, subtotalVenta } from "@/lib/venta-calculos";

describe("cálculos de venta para captura", () => {
  it("convierte gramos a libras", () => { expect(pesoEnLibras(453.59237, "g")).toBe(1); });
  it("calcula el subtotal redondeado a centavos", () => { expect(subtotalVenta(15, 2)).toBe(30); });
  it("calcula merma y rendimiento reales", () => { expect(calcularMermaVenta(20, 18)).toMatchObject({ mermaLb: 2, mermaPct: 10, rendimientoPct: 90, semaforo: "rojo" }); });
  it("no calcula merma sin peso vivo", () => { expect(calcularMermaVenta(0, 15)).toBeNull(); });
});
