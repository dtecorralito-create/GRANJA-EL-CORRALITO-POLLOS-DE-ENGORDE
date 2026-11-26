import { describe, expect, it } from "vitest";
import { analisisDiario, biomasa, diasProyectados, desviacion, edadOperacion, estado, estadoDesviacionPeso, gdp, referencia, resumenMortalidad } from "@/lib/operacion-diaria";

describe("operación diaria", () => {
  it("calcula edad de lote respetando días de calendario", () => expect(edadOperacion("2026-01-01", "2026-01-08")).toBe(8));
  it("interpola y extrapola la curva", () => {
    const c = [{ genetica: "Ross", edad_dias: 1, peso_lb: 1, consumo_dia_lb: 0.1, consumo_acum_lb: null }, { genetica: "Ross", edad_dias: 3, peso_lb: 3, consumo_dia_lb: 0.3, consumo_acum_lb: null }];
    expect(referencia(c, "Ross", 2)).toBe(2);
    expect(referencia(c, "Ross", 4)).toBe(4);
  });
  it("aplica semáforo ascendente, descendente y vacío", () => { expect(estado(10, 8, 5)).toBe("Bien"); expect(estado(7, 8, 5)).toBe("Atención"); expect(estado(4, 8, 5)).toBe("Mal"); expect(estado(2, 5, 8)).toBe("Bien"); expect(estado(null, 5, 8)).toBe("Sin datos"); });
  it("calcula desviación porcentual", () => expect(desviacion(1.1, 1)).toBeCloseTo(10));
  it("evalúa el peso con los umbrales negativos de la curva", () => { expect(estadoDesviacionPeso(20, 5, 10)).toBe("Bien"); expect(estadoDesviacionPeso(-7, 5, 10)).toBe("Atención"); expect(estadoDesviacionPeso(-11, 5, 10)).toBe("Mal"); });
  it("calcula GDP sólo con días positivos", () => { expect(gdp(2, 1, 2)).toBe(0.5); expect(gdp(2, 1, 0)).toBe(0); });
  it("calcula biomasa viva", () => expect(biomasa(100, 2.5)).toBe(250));
  it("proyecta días y cubre objetivo alcanzado o GDP nulo", () => { expect(diasProyectados(2, 3, 0.4)).toBe(3); expect(diasProyectados(4, 3, 0.4)).toBe(0); expect(diasProyectados(2, 3, 0)).toBeNull(); });
  it("resume mortalidad por motivo y porcentaje", () => expect(resumenMortalidad([{ motivo: "Calor" }, { motivo: "Calor" }, { motivo: "Otra" }], 100)).toEqual({ total: 3, porcentaje: 3, porMotivo: [{ motivo: "Calor", cantidad: 2 }, { motivo: "Otra", cantidad: 1 }] }));
  it("analiza consumo y amplitud térmica", () => { const a = analisisDiario(110, 100, 1, 20, 27, 10, 20, 5, 7); expect(a.frase).toBe("ATENCIÓN"); expect(a.amplitud).toBe(7); });
});
