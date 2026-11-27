import { describe, expect, it } from "vitest";
import { normalizarPeso, resumenPreventa } from "@/lib/preventa";

describe("pesaje preventa", () => {
  it("convierte gramos a libras", () => { expect(normalizarPeso(453.59237, "g")).toBe(1); });
  it("promedia pesajes válidos", () => { expect(resumenPreventa([{ peso_lb: 2 }, { peso_lb: 4 }]).promedio).toBe(3); });
  it("marca fuera de rango después de cinco pesajes válidos", () => { expect(resumenPreventa([{ peso_lb: 2 }, { peso_lb: 2 }, { peso_lb: 2 }, { peso_lb: 2 }, { peso_lb: 2 }, { peso_lb: 3 }]).outliers).toBe(1); });
});
