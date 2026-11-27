import { describe, expect, it } from "vitest";
import { calcularIndicadoresGenerales, porcentajeMortalidad, resumirImportes } from "@/lib/inicio-dashboard";

const parametros = { VIAB_VERDE: 95, VIAB_ROJO: 90, MORT_VERDE: 3, MORT_ROJO: 5, ICA_VERDE: 1.8, ICA_ROJO: 2.2, GDP_VERDE: 0.12, GDP_ROJO: 0.1 };

describe("indicadores de inicio", () => {
  it("suma ingresos y gastos por lote sin perder lotes vacíos", () => {
    expect(resumirImportes(["A", "B"], [{ id_lote: "A", monto: 12.5 }], [{ id_lote: "A", monto: 2 }])).toEqual([
      { id_lote: "A", ingresos: 12.5, gastos: 2 },
      { id_lote: "B", ingresos: 0, gastos: 0 },
    ]);
  });

  it("calcula mortalidad ponderada entre lotes", () => {
    expect(porcentajeMortalidad(15, 300)).toBe(5);
  });

  it("devuelve cero de mortalidad si no hay aves iniciales", () => {
    expect(porcentajeMortalidad(3, 0)).toBe(0);
  });

  it("calcula ICA con alimento consumido y producción viva más vendida", () => {
    const r = calcularIndicadoresGenerales([
      { avesIniciales: 100, bajas: 5, vendidas: 10, avesVivas: 85, pesoInicial: 0.1, pesoActual: 2, pesoEsperado: 2.2, edad: 20, alimentoLb: 300, lbVendidas: 20 },
    ], parametros);
    expect(r.avesVivas).toBe(85);
    expect(r.mortalidad).toBe(5);
    expect(r.ica).toBeCloseTo(300 / 190);
    expect(r.desviacionPeso).toBeCloseTo(-9.0909, 3);
  });

  it("pondera el peso promedio por las aves vivas de cada lote", () => {
    const r = calcularIndicadoresGenerales([
      { avesIniciales: 100, bajas: 0, vendidas: 0, avesVivas: 90, pesoInicial: 0.1, pesoActual: 2, pesoEsperado: 2.2, edad: 20, alimentoLb: 0, lbVendidas: 0 },
      { avesIniciales: 10, bajas: 0, vendidas: 0, avesVivas: 10, pesoInicial: 0.1, pesoActual: 1, pesoEsperado: 1.1, edad: 20, alimentoLb: 0, lbVendidas: 0 },
    ], parametros);
    expect(r.pesoPromedio).toBeCloseTo(190 / 100);
  });

  it("deja el ICA sin producción en cero y el peso de referencia sin datos", () => {
    const r = calcularIndicadoresGenerales([], parametros);
    expect(r.ica).toBe(0);
    expect(r.pesoPromedio).toBe(0);
    expect(r.desviacionPeso).toBeNull();
  });
});
