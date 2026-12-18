import { describe, expect, it } from "vitest";
import { calcularDkpis, puntosDkpi } from "@/lib/dkpi-calculos";

const base = {
  avesIniciales: 100, bajas: 5, cerrado: false, avesVivas: 95,
  ventas: [{ fecha: "2026-01-01", aves: 10, pesoClienteLb: 50, pesoVivoLb: 55, real: true, ingreso: 100, precioLb: 2 }],
  pesoInicial: 0.1, pesos: [{ fecha: "2026-01-01", edad: 20, peso: 2, esperado: 2.1 }],
  alimentoLb: 300, costoPollitos: 20, costoAlimento: 60, costoSanidad: 5, gastos: [{ categoria: "Agua", monto: 15 }],
  avesPorPesajeLb: [2, 2.2, 1.8], dias: 20, edad: 20, areaM2: 12, parametros: {},
};

describe("KPIs completos del lote", () => {
  it("aplica los ejemplos de producción, merma y finanzas de la app Python", () => {
    const k = calcularDkpis(base);
    expect(k.kpis[0].valor).toBe(95);
    expect(k.kpis[1].valor).toBeCloseTo(300 / (55 + 190));
    expect(k.kpis[4].valor).toBeCloseTo(5 / 55 * 100);
    expect(k.finanzas.costoTotal).toBe(100);
    expect(k.finanzas.margen).toBe(0);
    expect(k.resumen.lbProducidas).toBe(245);
  });
  it("calcula uniformidad dentro de diez por ciento y CV muestral", () => {
    const k = calcularDkpis(base);
    expect(k.kpis[7].valor).toBe(100);
    expect(k.resumen.cv).toBeCloseTo(10);
  });
  it("omite merma real cuando la venta no tiene pesaje preventa", () => {
    const k = calcularDkpis({ ...base, ventas: [{ ...base.ventas[0], real: false, pesoVivoLb: null }] });
    expect(k.kpis[4].valor).toBeNull();
  });
  it("califica componentes con la misma escala lineal del score Python", () => {
    expect(puntosDkpi(2.3, 2.3, 2.5)).toBe(100);
    expect(puntosDkpi(2.5, 2.3, 2.5)).toBe(50);
    expect(puntosDkpi(2.7, 2.3, 2.5)).toBe(0);
  });
});

describe("score con ventas de pollo vivo", () => {
  it("el peso de una venta de pollo vivo cuenta como peso en pie", () => {
    const k = calcularDkpis({ ...base, ventas: [{ fecha: "2026-01-01", aves: 10, pesoClienteLb: 70, pesoVivoLb: null, real: false, ingreso: 100, precioLb: 1.43 }] });
    expect(k.resumen.lbProducidas).toBe(70 + 190);
    const peso = k.score.detalle.find((x) => x.clave === "PESO");
    expect(peso?.puntos).toBeGreaterThan(0);
  });
});
