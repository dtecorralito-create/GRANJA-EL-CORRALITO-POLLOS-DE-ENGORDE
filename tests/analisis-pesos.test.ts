import { describe, expect, it } from "vitest";
import { analizarPesos, leerListaPesos } from "@/lib/analisis-pesos";

const DOC = `1. 5.67
2. 6.89
3. 6.90
4. 7.10
5. 6.88
6. 7.23`;

describe("leer lista de pesos", () => {
  it("quita la numeración y lee los pesos en libras", () => {
    const l = leerListaPesos(DOC);
    expect(l.pesosLb).toEqual([5.67, 6.89, 6.9, 7.1, 6.88, 7.23]);
    expect(l.unidad).toBe("lb");
  });
  it("acepta coma decimal, paréntesis y líneas sueltas", () => {
    expect(leerListaPesos("1) 5,5\n2- 6\n7.25\nAve 4: 6.1").pesosLb).toEqual([5.5, 6, 7.25, 6.1]);
  });
  it("detecta gramos y convierte a libras", () => {
    const l = leerListaPesos("1. 2722\n2. 3175");
    expect(l.unidad).toBe("g");
    expect(l.pesosLb[0]).toBeCloseTo(6.0, 2);
  });
  it("ignora líneas sin peso", () => {
    expect(leerListaPesos("Muestra galpón 1\n1. 6.5").ignoradas).toEqual(["Muestra galpón 1"]);
  });
});

describe("analizar pesos", () => {
  const a = analizarPesos(leerListaPesos(DOC).pesosLb, { avesVivas: 1000, pesoReferencia: 6.5 })!;
  it("promedio, mínimo, máximo y uniformidad ±10 %", () => {
    expect(a.n).toBe(6);
    expect(a.promedio).toBeCloseTo(6.778, 3);
    expect(a.minimo).toBe(5.67);
    expect(a.maximo).toBe(7.23);
    expect(a.uniformidad).toBeCloseTo(83.3, 1); // 5.67 queda fuera (−16 %)
    expect(a.nivelUniformidad).toBe("buena");
  });
  it("con 6 aves la muestra es insuficiente", () => {
    expect(a.confiabilidad).toBe("insuficiente");
    expect(a.muestraRecomendada).toBeGreaterThanOrEqual(30);
  });
  it("libras estimadas para la venta con rango", () => {
    expect(a.librasVenta!.estimado).toBeCloseTo(6778.33, 1);
    expect(a.librasVenta!.minimo).toBeLessThan(a.librasVenta!.estimado);
    expect(a.librasVenta!.maximo).toBeGreaterThan(a.librasVenta!.estimado);
  });
  it("compara con la curva", () => {
    expect(a.vsCurva!.diferenciaPct).toBeCloseTo(4.3, 1);
  });
  it("muestra grande y pareja es confiable", () => {
    const pesos = Array.from({ length: 100 }, (_, i) => 6 + ((i % 10) - 4.5) * 0.06);
    const b = analizarPesos(pesos)!;
    expect(b.confiabilidad).toBe("confiable");
    expect(b.uniformidad).toBe(100);
  });
  it("lista vacía no da análisis", () => {
    expect(analizarPesos([])).toBeNull();
  });
});
