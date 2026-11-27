import { describe, expect, it } from "vitest";
import { calcularConversionSemanal, conversionEsperada } from "@/lib/conversion-calculos";
const referencias = Array.from({ length: 15 }, (_, edad) => ({ edad_dias: edad, peso_lb: 0.1 + edad * 0.1, consumo_dia_lb: 0.01 + edad * 0.01 }));
describe("conversión semanal", () => {
  it("calcula conversión de referencia con consumo semanal entre ganancia", () => { expect(conversionEsperada(referencias, 1)).toBeCloseTo(0.5); });
  it("calcula consumo registrado y ganancia de biomasa", () => { const r = calcularConversionSemanal({ ingreso: "2026-01-01", fechaFin: "2026-01-07", edadIngreso: 1, pesoInicial: 0.1, avesIniciales: 10, bajasPorFecha: [], registros: [{ fecha: "2026-01-03", consumo_alimento_lb: 4 }], entregas: [], controles: [{ fecha: "2026-01-07", edad_dias: 7, peso_prom_lb: 1 }], referencias, verde: 10, rojo: 20 }); expect(r[0].alimentoLb).toBe(4); expect(r[0].gananciaLb).toBeGreaterThan(0); });
  it("usa entrega como respaldo si falta consumo diario", () => { const r = calcularConversionSemanal({ ingreso: "2026-01-01", fechaFin: "2026-01-07", edadIngreso: 1, pesoInicial: 0.1, avesIniciales: 10, bajasPorFecha: [], registros: [], entregas: [{ fecha: "2026-01-02", cantidad_lb: 8 }], controles: [], referencias, verde: 10, rojo: 20 }); expect(r[0].alimentoLb).toBe(8); });
  it("devuelve semanas vacías con fechas inválidas", () => { expect(calcularConversionSemanal({ ingreso: "x", fechaFin: "y", edadIngreso: 1, pesoInicial: 0.1, avesIniciales: 1, bajasPorFecha: [], registros: [], entregas: [], controles: [], referencias, verde: 10, rojo: 20 })).toEqual([]); });
});


