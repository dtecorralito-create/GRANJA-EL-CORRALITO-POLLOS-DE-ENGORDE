import { describe, expect, it } from "vitest";
import { simularPrecio } from "@/lib/simulador-precio";

const base = { precioLb: 1, pollos: 10, pesoVivoLb: 6, costoLbVivo: 0.73, rendimientoPct: 90 };

describe("simulador de precio", () => {
  it("libras vivas y libras que ve el cliente (merma)", () => {
    const r = simularPrecio(base);
    expect(r.lbVivas).toBe(60);
    expect(r.lbCliente).toBe(54);
  });
  it("precio de equilibrio y referencias de 20, 30 y 40 %", () => {
    const r = simularPrecio(base);
    expect(r.precioEquilibrio).toBeCloseTo(0.81, 2); // 0.73 ÷ 0.90
    expect(r.referencias.map((x) => x.margen)).toEqual([20, 30, 40]);
    expect(r.referencias[0].precio).toBeCloseTo(0.97, 2);
    expect(r.referencias[1].precio).toBeCloseTo(1.05, 2);
    expect(r.referencias[2].precio).toBeCloseTo(1.14, 2);
  });
  it("buen precio entre 20 y 30 %: conviene", () => {
    const r = simularPrecio(base);
    expect(r.ganancia).toBe(10.2);
    expect(r.nivel).toBe("bueno");
    expect(r.conviene).toBe("Sí conviene");
  });
  it("niveles muy bueno y excelente", () => {
    expect(simularPrecio({ ...base, precioLb: 1.1 }).nivel).toBe("muy-bueno");
    expect(simularPrecio({ ...base, precioLb: 1.2 }).nivel).toBe("excelente");
  });
  it("gana poco por debajo del 20 %", () => {
    const r = simularPrecio({ ...base, precioLb: 0.9 });
    expect(r.nivel).toBe("poco");
    expect(r.conviene).toBe("Conviene con cuidado");
  });
  it("pierde por debajo del equilibrio: no conviene", () => {
    const r = simularPrecio({ ...base, precioLb: 0.7 });
    expect(r.nivel).toBe("pierde");
    expect(r.conviene).toBe("No conviene");
    expect(r.ganancia).toBeLessThan(0);
  });
  it("sin datos no inventa recomendaciones", () => {
    expect(simularPrecio({ ...base, pesoVivoLb: 0 }).nivel).toBe("sin-datos");
  });
});
