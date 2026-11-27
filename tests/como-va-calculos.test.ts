import { describe, expect, it } from "vitest";
import { calcularComoVa, estadoMenor } from "@/lib/como-va-calculos";
const base = { avesIniciales: 100, avesVivas: 90, mortalidad: 4, edad: 30, pesoInicial: 0.1, pesoActual: 3, pesoEsperado: 3.1, edadPeso: 30, pesoPrevio: 2, diasEntrePesos: 7, alimentoLb: 500, biomasaLb: 270, consumoRecienteLb: 25, avesConsumo: 90, consumoEsperadoLb: 0.28, gdpEsperado: 0.14, pesoObjetivoLb: 6, parametros: { MORT_VERDE: 4, MORT_ROJO: 6, ICA_VERDE: 2.3, ICA_ROJO: 2.5 } };
describe("diagnóstico del lote", () => {
  it("aplica los límites verde y amarillo", () => { expect(estadoMenor(2, 2, 3)).toBe("verde"); expect(estadoMenor(3, 2, 3)).toBe("amarillo"); });
  it("calcula mortalidad, ICA y ganancia diaria", () => { const r = calcularComoVa(base); expect(r.indicadores[0].valor).toBe(4); expect(r.indicadores[2].valor).toBe(500 / 270); expect(r.indicadores[3].valor).toBe(1 / 7); });
  it("recomienda revisar cuando hay indicadores rojos", () => { const r = calcularComoVa({ ...base, pesoActual: 1, pesoEsperado: 3, mortalidad: 20 }); expect(r.estado).toBe("rojo"); expect(r.recomendaciones.length).toBeGreaterThan(0); });
  it("devuelve sin datos para peso y consumo no registrados", () => { const r = calcularComoVa({ ...base, pesoActual: null, pesoEsperado: null, consumoRecienteLb: null }); expect(r.indicadores[1].estado).toBe("info"); expect(r.indicadores[4].valor).toBeNull(); });
});



