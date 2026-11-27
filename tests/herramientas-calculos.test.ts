import { describe, expect, it } from "vitest";
import { calcularPlanAlimento, consumoEnDia, contarAvisos, dentroDeRango, type FilaCurva } from "@/lib/herramientas-calculos";

const curva: FilaCurva[] = [
  { genetica: "Cobb 500", edad_dias: 1, consumo_dia_lb: 0.02 },
  { genetica: "Cobb 500", edad_dias: 3, consumo_dia_lb: 0.04 },
  { genetica: "Ross 308", edad_dias: 1, consumo_dia_lb: 0.03 },
];

describe("consumoEnDia", () => {
  it("interpola linealmente entre edades de la curva", () => expect(consumoEnDia(curva, "Cobb 500", 2)).toBeCloseTo(0.03));
  it("usa la última pendiente para extrapolar edades posteriores", () => expect(consumoEnDia(curva, "Cobb 500", 5)).toBeCloseTo(0.06));
  it("no mezcla genéticas distintas", () => expect(consumoEnDia(curva, "Ross 308", 1)).toBe(0.03));
  it("devuelve cero cuando no hay curva para la genética", () => expect(consumoEnDia(curva, "Hubbard", 2)).toBe(0));
});

describe("calcularPlanAlimento", () => {
  it("calcula consumo diario y total para las aves y días indicados", () => {
    const plan = calcularPlanAlimento(curva, "Cobb 500", 10, 1, 2, 100);
    expect(plan.gramosPorAveHoy).toBeCloseTo(0.02 * 453.59237);
    expect(plan.totalLb).toBeCloseTo(0.02 * 10 + 0.03 * 10);
    expect(plan.bultos).toBeCloseTo(0.005);
  });
  it("no calcula alimento para aves negativas", () => expect(calcularPlanAlimento(curva, "Cobb 500", -4, 1, 1).totalLb).toBe(0));
  it("devuelve un plan vacío si no quedan días", () => expect(calcularPlanAlimento(curva, "Cobb 500", 8, 4, 0).filas).toEqual([]));
});

describe("contarAvisos", () => {
  it("cuenta las alertas calculadas", () => expect(contarAvisos([{ id: "a", prioridad: "alta", titulo: "A" }, { id: "b", prioridad: "info", titulo: "B" }])).toBe(2));
  it("devuelve cero cuando no hay alertas", () => expect(contarAvisos([])).toBe(0));
});

describe("dentroDeRango", () => {
  it("incluye las fechas límite", () => expect(dentroDeRango("2026-11-27", "2026-11-27", "2026-11-27")).toBe(true));
  it("excluye fechas anteriores", () => expect(dentroDeRango("2026-11-26", "2026-11-27", "2026-11-30")).toBe(false));
});
