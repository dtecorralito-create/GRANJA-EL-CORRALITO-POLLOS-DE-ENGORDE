import { describe, expect, it } from "vitest";
import { calcularMerma } from "@/lib/merma";

describe("merma de venta", () => {
  it("calcula merma y rendimiento con peso real", () => { expect(calcularMerma(100, 94, 2, true).mermaPct).toBe(6); });
  it("no inventa merma sin pesaje", () => { expect(calcularMerma(100, 94, 2, false).mermaPct).toBeNull(); });
});
