import { describe, expect, it } from "vitest";
import { acumularConsumoReferencia, calcularPlanAlimento, curvaSemilla, interpolarReferencia } from "@/lib/dalim-calculos";

describe("cálculos de alimentación", () => {
  it("interpolarReferencia devuelve el valor exacto del día", () => {
    expect(interpolarReferencia(curvaSemilla("Cobb 500"), "Cobb 500", 7)?.peso_lb).toBeCloseTo(185 / 453.59237);
  });
  it("calcularPlanAlimento usa el consumo de hoy y las aves vivas", () => {
    const plan = calcularPlanAlimento(curvaSemilla("Cobb 500"), "Cobb 500", 7, 7, 10, 100);
    expect(plan.hoy?.totalLb).toBeCloseTo(10 * 35 / 453.59237);
    expect(plan.faltanteLb).toBeCloseTo(plan.hoy!.totalLb);
  });
  it("calcularPlanAlimento proyecta el peso del día objetivo", () => {
    const plan = calcularPlanAlimento(curvaSemilla("Cobb 500"), "Cobb 500", 2, 26, 304, 100);
    expect(plan.librasEsperadasSacrificio).toBeCloseTo((943 + (1524 - 943) * 5 / 7) / 453.59237 * 304);
  });
  it("interpolarReferencia indica ausencia de curva", () => {
    expect(interpolarReferencia([], "sin curva", 1)).toBeNull();
  });
  it("curvaSemilla acumula el consumo diario por ave", () => {
    const curva = curvaSemilla("Cobb 500");
    expect(curva[7].consumo_acum_lb).toBeCloseTo(curva.slice(0, 8).reduce((suma, fila) => suma + fila.consumo_dia_lb!, 0));
  });
  it("acumularConsumoReferencia corrige acumulados vacíos de la semilla", () => {
    const filas = [{ genetica: "Cobb 500", edad_dias: 0, peso_lb: 0, consumo_dia_lb: 0.01, consumo_acum_lb: 0 }, { genetica: "Cobb 500", edad_dias: 1, peso_lb: 0.1, consumo_dia_lb: 0.02, consumo_acum_lb: 0 }];
    expect(acumularConsumoReferencia(filas).map((fila) => fila.consumo_acum_lb)).toEqual([0.01, 0.03]);
  });
});
