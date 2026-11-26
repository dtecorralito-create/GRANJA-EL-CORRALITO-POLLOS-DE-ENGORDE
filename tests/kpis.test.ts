import { describe, expect, it } from "vitest";
import { calcularKpis, safeDiv } from "@/lib/kpis";

const parametros = { VIAB_VERDE: 95, VIAB_ROJO: 90, MORT_VERDE: 3, MORT_ROJO: 5, ICA_VERDE: 1.8, ICA_ROJO: 2.2, GDP_VERDE: 0.12, GDP_ROJO: 0.1 };
describe("KPIs productivos", () => {
  it("usa cero cuando una división tiene denominador cero", () => { expect(safeDiv(4, 0)).toBe(0); });
  it("calcula indicadores activos con ventas y biomasa en pie", () => {
    const r = calcularKpis({ avesIniciales: 100, mortalidad: 5, avesVendidas: 0, cerrado: false, pesoInicial: 0.1, pesoActual: 2, pesoEsperado: 2.2, dias: 20, alimentoLb: 300, lbVendidas: 0, avesVivas: 95, pesos: [{ fecha: "2026-01-01", peso: 1.8 }, { fecha: "2026-01-08", peso: 2 }], parametros });
    expect(r.kpis[0].valor).toBe(95);
    expect(r.kpis[1].valor).toBe(5);
    expect(r.kpis[2].valor).toBeCloseTo(300 / 190);
    expect(r.kpis[3].valor).toBeCloseTo(0.095);
    expect(r.biomasa).toBe(190);
    expect(r.kpis[5].valor).toBeCloseTo(-9.0909, 3);
  });
  it("usa aves vendidas para viabilidad al cerrar el lote", () => {
    const r = calcularKpis({ avesIniciales: 100, mortalidad: 8, avesVendidas: 90, cerrado: true, pesoInicial: 0.1, pesoActual: 2, pesoEsperado: 2, dias: 30, alimentoLb: 0, lbVendidas: 0, avesVivas: 0, pesos: [], parametros });
    expect(r.kpis[0].valor).toBe(90);
    expect(r.kpis[2].valor).toBe(0);
    expect(r.kpis[3].valor).toBeGreaterThan(0);
  });
  it("no duplica libras vendidas al calcular producción de un lote cerrado", () => {
    const r = calcularKpis({ avesIniciales: 100, mortalidad: 0, avesVendidas: 100, cerrado: true, pesoInicial: 0.1, pesoActual: 2, pesoEsperado: 2, dias: 30, alimentoLb: 300, lbVendidas: 1000, avesVivas: 100, pesos: [], parametros });
    expect(r.biomasa).toBe(1000);
    expect(r.lbProducidas).toBe(1200);
    expect(r.kpis[2].valor).toBe(0.25);
  });
  it("suma ventas autorizadas y biomasa remanente en lote activo", () => {
    const r = calcularKpis({ avesIniciales: 100, mortalidad: 0, avesVendidas: 10, cerrado: false, pesoInicial: 0.1, pesoActual: 2, pesoEsperado: 2, dias: 30, alimentoLb: 200, lbVendidas: 100, avesVivas: 90, pesos: [], parametros });
    expect(r.biomasa).toBe(180);
    expect(r.lbProducidas).toBe(280);
    expect(r.kpis[2].valor).toBeCloseTo(200 / 280);
  });
  it.each([[1.8, "verde"], [2, "amarillo"], [2.3, "rojo"]] as const)("clasifica ICA %s como %s", (ica, color) => {
    const r = calcularKpis({ avesIniciales: 100, mortalidad: 0, avesVendidas: 0, cerrado: false, pesoInicial: 1, pesoActual: 1, pesoEsperado: 1, dias: 1, alimentoLb: ica * 100, lbVendidas: 0, avesVivas: 100, pesos: [], parametros });
    expect(r.kpis[2].estado).toBe(color);
  });
  it("marca GDP negativo en rojo", () => {
    const r = calcularKpis({ avesIniciales: 10, mortalidad: 0, avesVendidas: 0, cerrado: false, pesoInicial: 2, pesoActual: 1, pesoEsperado: 1, dias: 1, alimentoLb: 10, lbVendidas: 0, avesVivas: 10, pesos: [], parametros });
    expect(r.kpis[3].estado).toBe("rojo");
  });
  it.each([[0.12, "verde"], [0.11, "amarillo"], [0.09, "rojo"]] as const)("clasifica GDP %s como %s", (gdp, color) => {
    const r = calcularKpis({ avesIniciales: 10, mortalidad: 0, avesVendidas: 0, cerrado: false, pesoInicial: 1, pesoActual: 1 + gdp, pesoEsperado: 1, dias: 1, alimentoLb: 10, lbVendidas: 0, avesVivas: 10, pesos: [], parametros });
    expect(r.kpis[3].estado).toBe(color);
  });
});
