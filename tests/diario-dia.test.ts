import { describe, expect, it } from "vitest";
import { agruparPorDia, textoConsumo } from "@/lib/diario-dia";

const fila = (fecha: string, lb: number | null, tipo: string | null, extra: Partial<{ agua: number; temp_min_c: number; temp_max_c: number; obs: string }> = {}) => ({
  fecha, consumo_alimento_lb: lb, tipo_alimento: tipo, agua: extra.agua ?? null, temp_min_c: extra.temp_min_c ?? null, temp_max_c: extra.temp_max_c ?? null, obs: extra.obs ?? null,
});

describe("registro diario agrupado por día", () => {
  it("la mezcla de dos alimentos suma el consumo del día", () => {
    const [dia] = agruparPorDia([fila("2026-11-27", 50, "Preinicial"), fila("2026-11-27", 50, "Finalizador")]);
    expect(dia.consumoLb).toBe(100);
    expect(dia.tipos).toEqual([{ tipo: "Preinicial", lb: 50 }, { tipo: "Finalizador", lb: 50 }]);
    expect(textoConsumo(dia)).toContain("mezcla: Preinicial 50.00 lb + Finalizador 50.00 lb");
  });
  it("días ordenados del más reciente al más antiguo", () => {
    expect(agruparPorDia([fila("2026-11-25", 10, "Inicial"), fila("2026-11-27", 20, "Inicial")]).map((d) => d.fecha)).toEqual(["2026-11-27", "2026-11-25"]);
  });
  it("temperaturas: mínima y máxima del día; agua sumada", () => {
    const [dia] = agruparPorDia([fila("2026-11-27", 5, "Inicial", { temp_min_c: 22, temp_max_c: 30, agua: 40 }), fila("2026-11-27", 5, "Engorde", { temp_min_c: 20, agua: 10 })]);
    expect([dia.tempMin, dia.tempMax, dia.agua]).toEqual([20, 30, 50]);
  });
  it("un día con un solo alimento", () => {
    expect(textoConsumo(agruparPorDia([fila("2026-11-27", 25.3, "Preinicial")])[0])).toBe("25.30 lb (11,476 g) · Preinicial");
  });
  it("solo observación, sin consumo", () => {
    const [dia] = agruparPorDia([fila("2026-11-27", null, null, { obs: "Lluvia" })]);
    expect(dia.consumoLb).toBeNull();
    expect(textoConsumo(dia)).toBe("Sin dato");
  });
});
