import { describe, expect, it } from "vitest";
import { librasDesdeCantidad, planAlimento } from "@/lib/alimento";

describe("plan de alimento", () => {
  it("convierte gramos por ave en libras y bultos", () => {
    expect(planAlimento(100, 100, 100)).toEqual({ gramosPorAve: 100, totalLb: 22.046226218487758, bultos: 0.22046226218487758 });
  });
  it("trata aves negativas como cero", () => {
    expect(planAlimento(100, -4)).toEqual({ gramosPorAve: 100, totalLb: 0, bultos: 0 });
  });
  it("convierte bultos de 100 lb", () => { expect(librasDesdeCantidad(2.5, "bulto")).toBe(250); });
  it("mantiene la cantidad cuando la unidad es lb", () => { expect(librasDesdeCantidad(23, "lb")).toBe(23); });
});
