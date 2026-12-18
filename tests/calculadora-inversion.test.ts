import { describe, expect, it } from "vitest";
import { alimentoPorEtapa, avesFinales, avesPromedio, calcularInversion, planCompras } from "@/lib/calculadora-inversion";

const curva = Array.from({ length: 48 }, (_, i) => ({ edad_dias: i + 1, consumo_dia_lb: 0.1, peso_lb: 0.1 * (i + 1) }));

describe("calculadora de inversión", () => {
  it("reparte el alimento por etapa desde el día indicado", () => {
    const e = alimentoPorEtapa(curva, 1, 48, 100);
    expect(e.map((x) => x.etapa)).toEqual(["Preinicial", "Inicial", "Engorde", "Finalizador"]);
    expect(e[0].lb).toBeCloseTo(7 * 0.1 * 100);
    expect(e.reduce((s, x) => s + x.lb, 0)).toBeCloseTo(48 * 0.1 * 100);
    const desde45 = alimentoPorEtapa(curva, 45, 48, 100);
    expect(desde45).toHaveLength(1);
    expect(desde45[0].lb).toBeCloseTo(4 * 0.1 * 100);
  });
  it("aves con mortalidad", () => {
    expect(avesFinales(300, 5)).toBe(285);
    expect(avesPromedio(300, 10)).toBe(285);
  });
  it("usa primero la bodega y redondea bultos hacia arriba", () => {
    const p = planCompras([{ etapa: "Engorde", tipo: "Engorde", lb: 250, precioLb: 0.3 }, { etapa: "Finalizador", tipo: "Engorde", lb: 100, precioLb: 0.3 }], { Engorde: 120 }, 100);
    expect(p[0].stockUsadoLb).toBe(120);
    expect(p[0].bultos).toBe(2);
    expect(p[1].stockUsadoLb).toBe(0);
    expect(p[1].bultos).toBe(1);
    expect(p[0].costoConsumo).toBe(75);
  });
  it("calcula costo por libra, merma y retorno por escenario", () => {
    const alimento = planCompras([{ etapa: "Engorde", tipo: "Engorde", lb: 1000, precioLb: 0.3 }], {}, 100);
    const r = calcularInversion({ yaInvertido: 0, costoPollitos: 200, alimento, otros: [{ concepto: "Mano de obra", monto: 100 }], avesFinales: 100, pesoVivoAveLb: 7, mermaPct: 25,
      avesVendidasPrevias: 0, lbVendidasPrevias: 0, ingresosPrevios: 0, escenarios: [{ aves: 60, tipo: "Vivo", precioLb: 1.25 }, { aves: 40, tipo: "Procesado", precioLb: 2 }] });
    expect(r.inversionTotal).toBe(600);
    expect(r.costoLbVivo).toBeCloseTo(600 / 700, 2);
    expect(r.pesoProcesado).toBe(5.25);
    expect(r.mermaLbAve).toBe(1.75);
    expect(r.escenarios[0].ingreso).toBe(525);
    expect(r.escenarios[1].ingreso).toBe(420);
    expect(r.ingresoTotal).toBe(945);
    expect(r.gananciaTotal).toBe(345);
    expect(r.roiTotalPct).toBe(57.5);
    expect(r.avesSinVender).toBe(0);
  });
});
