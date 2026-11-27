import { describe, expect, it } from "vitest";
import { fechaFinRetiro, retiroActivo } from "@/lib/sanidad";

describe("retiro sanitario", () => {
  it("calcula fecha de fin", () => expect(fechaFinRetiro("2026-11-26", 3)).toBe("2026-11-29"));
  it("considera activo el día de fin y elige el retiro más largo", () => {
    expect(retiroActivo([{ fecha: "2026-11-24", dias_retiro: 2 }, { fecha: "2026-11-25", dias_retiro: 4 }], "2026-11-26")?.fin).toBe("2026-11-29");
  });
  it("devuelve nulo cuando no hay retiro activo", () => expect(retiroActivo([{ fecha: "2026-11-20", dias_retiro: 2 }], "2026-11-26")).toBeNull());
});
