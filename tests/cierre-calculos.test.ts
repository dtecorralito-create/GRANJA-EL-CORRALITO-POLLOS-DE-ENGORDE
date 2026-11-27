import { describe, expect, it } from "vitest";
import { calcularResumenCierre } from "@/lib/cierre-calculos";

describe("resumen económico de cierre", () => {
  it("suma costos e ingresos y calcula producción, ICA y costo por libra", () => {
    const r = calcularResumenCierre({ avesIniciales: 100, mortalidad: 5, avesVendidas: 90, avesVivas: 5, pesoPromedioLb: 2, alimentoLb: 300, ingresosVentas: 500, ingresosExtra: 20, gastos: 40, costoAlimento: 100, costoSanidad: 10, costoPollitos: 50 });
    expect(r.librasProducidas).toBe(190);
    expect(r.ica).toBeCloseTo(300 / 190);
    expect(r.utilidad).toBe(320);
    expect(r.costoPorLb).toBeCloseTo(200 / 190);
    expect(r.viabilidadPct).toBe(95);
  });
  it("devuelve ratios en cero cuando no hay aves ni libras producidas", () => {
    const r = calcularResumenCierre({ avesIniciales: 0, mortalidad: 0, avesVendidas: 0, avesVivas: 0, pesoPromedioLb: 0, alimentoLb: 0, ingresosVentas: 0, ingresosExtra: 0, gastos: 0, costoAlimento: 0, costoSanidad: 0, costoPollitos: 0 });
    expect(r.ica).toBe(0);
    expect(r.costoPorLb).toBe(0);
    expect(r.viabilidadPct).toBe(0);
  });
});
