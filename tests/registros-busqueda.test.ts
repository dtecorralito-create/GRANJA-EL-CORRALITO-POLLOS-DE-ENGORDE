import { describe, expect, it } from "vitest";
import { coincideBusqueda } from "@/lib/registros";

describe("coincideBusqueda", () => {
  const valores = ["Venta", "10 aves", "María López", null, 81.88, "LOTE-2026-11-03-COBB-500", "Galpón 1"];
  it("sin texto muestra todo", () => expect(coincideBusqueda("  ", valores)).toBe(true));
  it("ignora mayúsculas y tildes", () => expect(coincideBusqueda("MARIA", valores)).toBe(true));
  it("exige todas las palabras", () => {
    expect(coincideBusqueda("lopez galpon", valores)).toBe(true);
    expect(coincideBusqueda("lopez galpon 2 pedro", valores)).toBe(false);
  });
  it("encuentra lotes y montos", () => {
    expect(coincideBusqueda("cobb-500", valores)).toBe(true);
    expect(coincideBusqueda("81.88", valores)).toBe(true);
  });
});
