import { describe, expect, it } from "vitest";
import {
  codigoGenetica,
  costoPollitoPorAve,
  edadLote,
  etapaDeDia,
  etapas,
  generarIdLote,
  hoyGranja,
  puedeReducirAves,
  tarjetaLote,
  validarNuevoLote,
  type Lote,
} from "../lib/lotes";

// Reglas copiadas de la app actual (logica/operacion.generar_id_lote, logica/base.codigo/edad_lote,
// logica/alimentacion.etapa_de_dia/etapas/estado_lote).

const loteBase: Lote = {
  id_lote: "LOTE-2026-01-01-COBB-500",
  fecha_ingreso: "2026-01-01",
  genetica: "Cobb 500",
  aves_iniciales: 100,
  dias_objetivo: 45,
  estado: "Activo",
  fecha_cierre: null,
  galpon: null,
  area_m2: null,
  proveedor: null,
  peso_inicial_lb: null,
  costo_pollito_total: null,
  obs: null,
};

describe("código de genética e id del lote", () => {
  it("Cobb 500 → COBB-500", () =>
    expect(codigoGenetica("Cobb 500")).toBe("COBB-500"));
  it("Ross 308 → ROSS-308", () =>
    expect(codigoGenetica("Ross 308")).toBe("ROSS-308"));
  it("quita tildes y eñes", () =>
    expect(codigoGenetica("Pío Ñandú")).toBe("PIO-NANDU"));
  it("id sin choque", () =>
    expect(generarIdLote("2026-11-25", "Cobb 500", [])).toBe(
      "LOTE-2026-11-25-COBB-500",
    ));
  it("id con choque → -2", () =>
    expect(
      generarIdLote("2026-11-25", "Cobb 500", ["LOTE-2026-11-25-COBB-500"]),
    ).toBe("LOTE-2026-11-25-COBB-500-2"));
  it("id con -2 existente → -3 (sin distinguir mayúsculas)", () =>
    expect(
      generarIdLote("2026-11-25", "Cobb 500", [
        "lote-2026-11-25-cobb-500",
        "LOTE-2026-11-25-COBB-500-2",
      ]),
    ).toBe("LOTE-2026-11-25-COBB-500-3"));
});

describe("edad y etapas (N = 45)", () => {
  it("mismo día del ingreso = día 1", () =>
    expect(edadLote("2026-01-01", "2026-01-01")).toBe(1));
  it("10 días después = día 11", () =>
    expect(edadLote("2026-01-01", "2026-01-11")).toBe(11));
  it.each([
    [7, "Preinicial"],
    [8, "Inicial"],
    [21, "Inicial"],
    [22, "Engorde"],
    [40, "Engorde"],
    [41, "Finalizador"],
    [45, "Finalizador"],
  ])("día %i → %s", (dia, etapa) => expect(etapaDeDia(dia, 45)).toBe(etapa));
  it("tramos exactos de la barra", () =>
    expect(etapas(45).map((t) => [t.etapa, t.desde, t.hasta])).toEqual([
      ["Preinicial", 1, 7],
      ["Inicial", 8, 21],
      ["Engorde", 22, 40],
      ["Finalizador", 41, 45],
    ]));
  it("usa umbrales de etapa configurables", () => {
    const parametros = { preinicialHasta: 5, inicialHasta: 18, diasFinalizador: 7, diasObjetivoDefault: 45 };
    expect(etapaDeDia(6, 45, parametros)).toBe("Inicial");
    expect(etapaDeDia(39, 45, parametros)).toBe("Finalizador");
    expect(etapas(45, parametros)).toEqual([
      { etapa: "Preinicial", desde: 1, hasta: 5 },
      { etapa: "Inicial", desde: 6, hasta: 18 },
      { etapa: "Engorde", desde: 19, hasta: 38 },
      { etapa: "Finalizador", desde: 39, hasta: 45 },
    ]);
  });
});

describe("tarjeta del lote", () => {
  it("fecha de sacrificio = ingreso + 44 días con N = 45", () =>
    expect(tarjetaLote(loteBase, "2026-01-10").fechaSacrificio).toBe(
      "2026-02-14",
    ));
  it("lote cerrado usa la fecha de cierre para el día", () =>
    expect(
      tarjetaLote(
        { ...loteBase, estado: "Cerrado", fecha_cierre: "2026-01-20" },
        "2026-03-01",
      ).dia,
    ).toBe(20));
  it("aves vivas nunca negativas", () =>
    expect(
      tarjetaLote(loteBase, "2026-01-10", { bajas: 80, vendidas: 50 })
        .avesVivas,
    ).toBe(0));
  it("aves vivas = iniciales − bajas − vendidas", () =>
    expect(
      tarjetaLote(loteBase, "2026-01-10", { bajas: 3, vendidas: 10 }).avesVivas,
    ).toBe(87));
});

describe("validar nuevo lote", () => {
  const datos = {
    fecha_ingreso: "2026-01-01",
    aves_iniciales: "500",
    genetica: "Cobb 500",
    dias_objetivo: "45",
  };
  it("rechaza fecha futura", () =>
    expect(validarNuevoLote({ ...datos, fecha_ingreso: "2999-01-01" }).ok).toBe(
      false,
    ));
  it("rechaza 0 aves", () =>
    expect(validarNuevoLote({ ...datos, aves_iniciales: "0" }).ok).toBe(false));
  it("rechaza genética fuera del catálogo", () =>
    expect(validarNuevoLote({ ...datos, genetica: "Otra" }).ok).toBe(false));
  it("convierte 2200 g → 4.85 lb", () => {
    const r = validarNuevoLote({
      ...datos,
      peso_inicial: "2200",
      unidad_peso: "g",
    });
    expect(r.ok && r.datos.peso_inicial_lb).toBe(4.85);
  });
  it("hoy de la granja tiene formato aaaa-mm-dd", () =>
    expect(hoyGranja()).toMatch(/^\d{4}-\d{2}-\d{2}$/));
});

describe("reducir aves iniciales", () => {
  it("permite si no baja de lo ya salido", () =>
    expect(puedeReducirAves(100, 30, 20)).toBe(true));
  it("rechaza si baja de lo ya salido", () =>
    expect(puedeReducirAves(40, 30, 20)).toBe(false));
});

describe("costo por pollito", () => {
  it("divide el costo general entre las aves iniciales", () => {
    expect(costoPollitoPorAve(1250, 500)).toBe(2.5);
  });
});
