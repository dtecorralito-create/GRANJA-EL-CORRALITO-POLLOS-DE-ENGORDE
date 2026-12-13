import { describe, expect, it } from "vitest";
import { simularPrecio } from "@/lib/simulador-precio";

const base = { precioLb: 1, pollos: 10, pesoVivoLb: 6, costoLbVivo: 0.73, rendimientoPct: 90, margenObjetivoPct: 20 };

describe("simulador de precio", () => {
  it("libras vivas y libras que ve el cliente (merma)", () => {
    const r = simularPrecio(base);
    expect(r.lbVivas).toBe(60);
    expect(r.lbCliente).toBe(54);
  });
  it("precio de equilibrio y recomendado por libra cliente", () => {
    const r = simularPrecio(base);
    expect(r.precioEquilibrio).toBeCloseTo(0.81, 2); // 0.73 ÷ 0.90
    expect(r.precioRecomendado).toBeCloseTo(0.97, 2); // × 1.20
  });
  it("buen precio cuando supera el recomendado", () => {
    const r = simularPrecio(base);
    expect(r.ingreso).toBe(54);
    expect(r.costo).toBe(43.8);
    expect(r.ganancia).toBe(10.2);
    expect(r.nivel).toBe("bueno");
  });
  it("gana poco entre equilibrio y recomendado", () => {
    expect(simularPrecio({ ...base, precioLb: 0.9 }).nivel).toBe("poco");
  });
  it("pierde por debajo del equilibrio", () => {
    const r = simularPrecio({ ...base, precioLb: 0.7 });
    expect(r.nivel).toBe("pierde");
    expect(r.ganancia).toBeLessThan(0);
  });
  it("sin datos no inventa recomendaciones", () => {
    expect(simularPrecio({ ...base, pesoVivoLb: 0 }).nivel).toBe("sin-datos");
  });
});
