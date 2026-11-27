import { describe, expect, it } from "vitest";
import { aLibras, calcularControl, calcularIndicadoresControl, calcularMuestraInicial, edadEnDias, pesoDeCurva } from "@/lib/peso-control";

const curva = [
  { genetica: "Cobb 500", edad_dias: 0, peso_lb: 0.1 },
  { genetica: "Cobb 500", edad_dias: 10, peso_lb: 0.5 },
  { genetica: "Cobb 500", edad_dias: 20, peso_lb: 1.1 },
];

describe("control semanal de peso", () => {
  it("convierte gramos a libras con el factor exacto", () => {
    expect(aLibras(453.59237, "g")).toBeCloseTo(1, 10);
  });

  it("calcula promedio individual desde gramos de una muestra inicial", () => {
    const calculo = calcularMuestraInicial(2200, 10, "g");
    expect(calculo.totalLb).toBeCloseTo(2200 / 453.59237, 10);
    expect(calculo.promedioLb).toBeCloseTo(220 / 453.59237, 10);
    expect(calculo.promedioG).toBeCloseTo(220, 10);
  });

  it("calcula GDP y biomasa del historial sin columnas almacenadas", () => {
    const indicadores = calcularIndicadoresControl({ peso: 1.2, pesoAnterior: 0.8, dias: 7, avesVivas: 90 });
    expect(indicadores.gdp).toBeCloseTo(0.4 / 7, 12);
    expect(indicadores.biomasa).toBe(108);
  });

  it("calcula edad del lote con edad de ingreso configurable", () => {
    expect(edadEnDias("2026-01-01", "2026-01-08", 1)).toBe(8);
  });

  it("interpola la curva entre edades registradas", () => {
    expect(pesoDeCurva(curva, "Cobb 500", 15)).toBeCloseTo(0.8, 10);
  });

  it("usa la curva estándar cuando no hay curva genética propia", () => {
    const fila = [{ genetica: "ESTANDAR", edad_dias: 7, peso_lb: 0.4 }];
    expect(pesoDeCurva(fila, "Ross 308", 21)).toBe(0.4);
  });

  it("extrapola la curva después del último punto", () => {
    expect(pesoDeCurva(curva, "Cobb 500", 30)).toBeCloseTo(1.7, 10);
  });

  it("calcula promedio, conversión a gramos y desviación en vivo", () => {
    const resultado = calcularControl({
      fecha: "2026-01-11",
      ingreso: "2026-01-01",
      edadIngreso: 1,
      muestra: 2,
      pesoTotal: 1,
      unidad: "lb",
      curva,
      genetica: "Cobb 500",
      verde: 5,
      rojo: 10,
    });
    expect(resultado.promedio).toBe(0.5);
    expect(resultado.promedioG).toBeCloseTo(226.796185, 6);
    expect(resultado.esperado).toBeCloseTo(0.56, 10);
    expect(resultado.desviacion).toBeCloseTo(-10.7142857, 6);
    expect(resultado.estado).toBe("Mal");
  });
});
