import { describe, expect, it } from "vitest";
import { datosEtapa, fechaISO, parametrosEtapaDesdeFilas, porcentaje, prepararBajasSemanales, prepararConsumoSemanal, ultimosSieteDias } from "@/lib/ficha-lote";

describe("utilidades de ficha de lote", () => {
  it("calcula una fecha ISO varios días antes sin depender de la zona horaria", () => {
    expect(fechaISO(6, "2026-11-26")).toBe("2026-11-20");
  });

  it("ordena los siete días terminando en la fecha indicada", () => {
    expect(ultimosSieteDias("2026-11-26")).toEqual(["2026-11-20", "2026-11-21", "2026-11-22", "2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26"]);
  });

  it("suma consumos diarios y completa los días sin registros con cero", () => {
    const resultado = prepararConsumoSemanal([{ fecha: "2026-11-26", consumo_alimento_lb: 4 }, { fecha: "2026-11-26", consumo_alimento_lb: 2.25 }], "2026-11-26");
    expect(resultado[6]).toEqual({ fecha: "2026-11-26", etiqueta: "11/26", alimento: 6.25 });
    expect(resultado[0].alimento).toBe(0);
  });

  it("suma las aves reportadas por fecha", () => {
    const resultado = prepararBajasSemanales([{ fecha: "2026-11-26", num_ave: 2 }, { fecha: "2026-11-26", num_ave: 3 }], "2026-11-26");
    expect(resultado[6]).toEqual({ fecha: "2026-11-26", bajas: 5 });
  });

  it("evita porcentajes inválidos si el lote no tiene aves iniciales", () => {
    expect(porcentaje(4, 0)).toBe(0);
  });

  it("calcula etapa, días faltantes y tramo siguiente con parámetros del lote", () => {
    const etapa = datosEtapa("2026-11-01", "2026-11-10", 45, { preinicialHasta: 7, inicialHasta: 21, diasFinalizador: 5 });
    expect(etapa.dia).toBe(10);
    expect(etapa.etapa).toBe("Inicial");
    expect(etapa.faltan).toBe(35);
    expect(etapa.siguiente).toEqual({ etapa: "Engorde", enDias: 12 });
    expect(etapa.tramos.reduce((total, tramo) => total + tramo.ancho, 0)).toBeCloseTo(100);
  });

  it("usa valores de respaldo cuando falta un parámetro de etapa", () => {
    expect(parametrosEtapaDesdeFilas([{ nombre: "DIAS_PREINICIAL", valor: 5 }])).toMatchObject({ preinicialHasta: 5, inicialHasta: 21, diasFinalizador: 5 });
  });
});
