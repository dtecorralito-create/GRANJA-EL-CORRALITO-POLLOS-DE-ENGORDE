import { describe, expect, it } from "vitest";
import { csvReporte, indicadoresComparacion } from "@/lib/reportes-calculos";

describe("csvReporte", () => {
  it("exporta UTF-8 con BOM, separador punto y coma y comillas escapadas", () => {
    expect(csvReporte(["Cliente", "Total"], [{ Cliente: 'Granja "A"', Total: 4 }])).toBe('\uFEFF"Cliente";"Total"\r\n"Granja ""A""";"4"');
  });
});

describe("indicadoresComparacion", () => {
  it("calcula mortalidad, viabilidad e ICA con datos del lote", () => {
    expect(indicadoresComparacion([{ id: "L1", estado: "Activo", aves: 100, vivas: 90, bajas: 10, peso: 2, alimento: 360, ventas: 0 }])[0]).toMatchObject({ mortalidadPct: 10, viabilidadPct: 90, ica: 2 });
  });
  it("deja ICA nulo cuando falta peso o aves vivas", () => {
    expect(indicadoresComparacion([{ id: "L1", estado: "Cerrado", aves: 0, vivas: 0, bajas: 0, peso: null, alimento: 0, ventas: 0 }])[0].ica).toBeNull();
  });
});
