import { describe, expect, it } from "vitest";
import type { Lote } from "@/lib/lotes";
import { cambioSemanal, pendientesHoy, resumirLote, serieVentas, ventasPorTipo, type DatosLotes, type VentaResumen } from "@/lib/resumen-lote";

const lote: Lote = { id_lote: "A", fecha_ingreso: "2026-01-01", genetica: "Cobb 500", aves_iniciales: 100, dias_objetivo: 4, estado: "Activo", fecha_cierre: null, galpon: "1", area_m2: null, proveedor: null, peso_inicial_lb: 0.1, costo_pollito_total: 80, obs: null };
const venta = (v: Partial<VentaResumen>): VentaResumen => ({ id_lote: "A", fecha: "2026-01-02", tipo_producto: "Vivo", ingreso_usd: 0, saldo_usd: 0, aves_vendidas: 0, ...v });
const datos: DatosLotes = {
  conteos: [{ id_lote: "A", bajas: 5, vendidas: 10 }],
  pesos: [{ id_lote: "A", edad_dias: 2, peso_prom_lb: 1, fecha: "2026-01-02" }],
  referencias: [1, 2, 3].map((d) => ({ genetica: "ESTANDAR", edad_dias: d, peso_lb: d, consumo_dia_lb: 0.1, consumo_acum_lb: null })),
  dinero: {
    ventas: [venta({ ingreso_usd: 50, saldo_usd: 20, aves_vendidas: 10, peso_pesado_lb: 15 }), venta({ id_lote: "B", ingreso_usd: 999 })],
    extras: [{ id_lote: "A", fecha: "2026-01-03", total: 5, pagado: false }],
    gastos: [{ id_lote: "A", monto: 10 }], sanidad: [{ id_lote: "A", monto_usd: 5 }],
    entregas: [{ id_lote: "A", cantidad_lb: 20, costo_lb: 0.25 }],
  },
};

describe("resumen del lote", () => {
  it("calcula aves, peso y dinero sin mezclar lotes", () => {
    const r = resumirLote(lote, "2026-01-02", datos);
    expect(r).toMatchObject({ avesVivas: 85, bajas: 5, vendidas: 10, mortalidadPct: 5, viabilidadPct: 95, ultimoPeso: { lb: 1, dia: 2 } });
    expect(r.comidaHoyLb).toBeCloseTo(8.5);
    expect(r.dinero).toMatchObject({ invertido: 100, ingresos: 55, balance: -45, porCobrar: 25, costoLbHoy: 1, costoPollito: 0.8 });
    // La curva termina el día 3 y el objetivo es el 4: usa 3 lb × 95 aves y solo el alimento conocido.
    expect(r.dinero?.costoLbCierre).toBeCloseTo((100 + 9.5 * 0.25) / 285, 2);
  });
  it("el operario no recibe nada de dinero", () => {
    expect(resumirLote({ ...lote, costo_pollito_total: null }, "2026-01-02", { ...datos, dinero: null }).dinero).toBeNull();
  });
  it("no falla sin pesos, curva ni ventas", () => {
    const r = resumirLote(lote, "2026-01-02", { conteos: [], pesos: [], referencias: [], dinero: { ventas: [], extras: [], gastos: [], sanidad: [], entregas: [] } });
    expect(r).toMatchObject({ avesVivas: 100, ultimoPeso: null, comidaHoyLb: null, librasSacrificio: null });
    expect(r.dinero).toMatchObject({ invertido: 80, ingresos: 0, costoLbHoy: null, costoLbCierre: null });
  });
});

describe("gráfica de ventas", () => {
  const v = [venta({ fecha: "2026-01-02", ingreso_usd: 10.1, aves_vendidas: 2 }), venta({ fecha: "2026-01-04", ingreso_usd: 20.2, tipo_producto: "Procesado", aves_vendidas: 3 }), venta({ id_lote: "B", fecha: "2026-01-04", ingreso_usd: 5 })];
  it("acumula por día, con los días sin ventas en cero", () => {
    const s = serieVentas(v, [], "2026-01-05");
    expect(s.map((f) => f.total)).toEqual([10.1, 0, 25.2, 0]);
    expect(s.at(-1)?.acumulado).toBe(35.3);
    expect(s[2].porLote).toEqual({ A: 20.2, B: 5 });
    expect(serieVentas([], [], "2026-01-05")).toEqual([]);
  });
  it("los tipos suman el mismo total", () => {
    const tipos = ventasPorTipo(v, [{ id_lote: "A", fecha: "2026-01-04", total: 4, pagado: true }]);
    expect(tipos).toEqual([{ tipo: "Vivo", monto: 15.1, aves: 2 }, { tipo: "Procesado", monto: 20.2, aves: 3 }, { tipo: "Ingresos extra", monto: 4, aves: null }]);
  });
  it("compara la última semana con la anterior", () => {
    expect(cambioSemanal([{ fecha: "2026-01-05", total: 10 }, { fecha: "2026-01-11", total: 10 }, { fecha: "2026-01-12", total: 30 }])).toBe(50);
    expect(cambioSemanal([{ fecha: "2026-01-05", total: 10 }])).toBeNull();
  });
});

describe("pendiente hoy", () => {
  const base = { hoy: "2026-01-20", lotes: [{ id: "A", galpon: "1", faltan: 10, ultimoPeso: "2026-01-14" }], diariosHoy: ["A"], porAutorizar: [], extrasPorAutorizar: [], porEntregar: 0 };
  it("queda vacío cuando todo está al día", () => expect(pendientesHoy(base)).toEqual([]));
  it("avisa sacrificio, alimento, peso, autorizaciones y entregas", () => {
    const p = pendientesHoy({ ...base, lotes: [{ id: "A", galpon: "1", faltan: 2, ultimoPeso: "2026-01-13" }], diariosHoy: [], porAutorizar: [{ id_lote: "A", monto: 1200 }], extrasPorAutorizar: [{ id_lote: "A", monto: 5 }], porEntregar: 1 });
    expect(p.map((x) => x.tipo)).toEqual(["sacrificio", "diario", "peso", "autorizar", "ingreso", "entregar"]);
    expect(p[0].titulo).toBe("Sacrificio en 2 días");
    expect(p[3].detalle).toBe("Total $1,200.00");
    expect(p[5].titulo).toBe("1 venta por entregar");
  });
});
