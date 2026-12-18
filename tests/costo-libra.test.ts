import { describe, expect, it } from "vitest";
import { alimentoFaltantePorAve, calcularCostoLibra, costoPromedioAlimento, librasVivasVendidas } from "@/lib/costo-libra";

const base = {
  costoPollitos: 256.11, costoAlimento: 0, costoGastos: 0, costoSanidad: 0,
  avesVivas: 306, pesoActualLb: null, pesoSacrificioLb: 6, alimentoFaltanteLbPorAve: 10, costoAlimentoLb: 0.3,
};

describe("inversión y costo por libra", () => {
  it("suma pollitos, alimento, gastos y sanidad", () => {
    const r = calcularCostoLibra({ ...base, costoAlimento: 100, costoGastos: 40, costoSanidad: 10 });
    expect(r.invertido).toBe(406.11);
  });
  it("costo por libra hasta hoy con el peso actual", () => {
    const r = calcularCostoLibra({ ...base, pesoActualLb: 1 });
    expect(r.librasHoy).toBe(306);
    expect(r.costoLbHoy).toBe(0.84);
  });
  it("sin peso actual no inventa el costo de hoy", () => {
    expect(calcularCostoLibra(base).costoLbHoy).toBeNull();
  });
  it("proyecta el cierre con el alimento que falta", () => {
    const r = calcularCostoLibra(base);
    expect(r.alimentoFaltanteLb).toBe(3060);
    expect(r.costoAlimentoFaltante).toBe(918);
    expect(r.invertidoCierre).toBe(1174.11);
    expect(r.librasCierre).toBe(1836);
    expect(r.costoLbCierre).toBe(0.64);
  });
  it("sin costo de alimento conocido no proyecta el cierre", () => {
    const r = calcularCostoLibra({ ...base, costoAlimentoLb: null });
    expect(r.costoLbCierre).toBeNull();
  });
  it("alimento faltante desde mañana hasta el día objetivo", () => {
    const curva = [1, 2, 3, 4, 5].map((edad) => ({ edad_dias: edad, consumo_dia_lb: 0.1 }));
    expect(alimentoFaltantePorAve(curva, 2, 4)).toBeCloseTo(0.2);
  });
  it("costo promedio ponderado del alimento", () => {
    expect(costoPromedioAlimento([{ cantidad_lb: 100, costo_lb: 0.3 }, { cantidad_lb: 300, costo_lb: 0.4 }, { cantidad_lb: 50, costo_lb: null }])).toBeCloseTo(0.375);
    expect(costoPromedioAlimento([])).toBeNull();
  });
});

describe("ventas en el costo por libra", () => {
  it("las libras vendidas siguen contando: vender no sube el costo por libra", () => {
    const antes = calcularCostoLibra({ ...base, costoPollitos: 1000, avesVivas: 100, pesoActualLb: 7, pesoSacrificioLb: 7, alimentoFaltanteLbPorAve: 0, costoAlimentoLb: null });
    const despues = calcularCostoLibra({ ...base, costoPollitos: 1000, avesVivas: 60, pesoActualLb: 7, pesoSacrificioLb: 7, alimentoFaltanteLbPorAve: 0, costoAlimentoLb: null, librasVendidasLb: 280 });
    expect(despues.librasHoy).toBe(700);
    expect(despues.costoLbHoy).toBe(antes.costoLbHoy);
  });
  it("la proyección al cierre no cambia al vender", () => {
    const comun = { ...base, costoPollitos: 1000, pesoActualLb: 6, pesoSacrificioLb: 8, alimentoFaltanteLbPorAve: 2, costoAlimentoLb: 0.3 };
    const antes = calcularCostoLibra({ ...comun, avesVivas: 100 });
    const despues = calcularCostoLibra({ ...comun, avesVivas: 60, avesVendidas: 40, librasVendidasLb: 240 });
    expect(despues.costoLbCierre).toBe(antes.costoLbCierre);
  });
  it("usa el peso vivo del preventa y solo ventas autorizadas", () => {
    expect(librasVivasVendidas([
      { estado_venta: "Autorizada", peso_pesado_lb: 40 },
      { estado_venta: "Autorizada", peso_pesado_lb: 30, peso_vivo_ref_lb: 40 },
      { estado_venta: "Progreso", peso_pesado_lb: 100 },
    ])).toBe(80);
  });
});
