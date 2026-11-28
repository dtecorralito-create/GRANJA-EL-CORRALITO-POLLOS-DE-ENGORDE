import { describe, expect, it } from "vitest";
import { accesosLote, tituloSeccion } from "@/lib/nav-lote";

const base = "/lotes/LOTE-2026-11-03-COBB-500";

describe("accesos del lote en celular", () => {
  it("el admin ve gastos, ingresos, editar y cierre", () => {
    const textos = accesosLote(base, true).flatMap((g) => g.items.map((i) => i.texto));
    expect(textos).toEqual(expect.arrayContaining(["Gastos", "Ingresos", "Editar lote", "Cierre"]));
  });
  it("el operario no ve accesos de dinero ni de administración", () => {
    const textos = accesosLote(base, false).flatMap((g) => g.items.map((i) => i.texto));
    expect(textos).not.toEqual(expect.arrayContaining(["Gastos"]));
    expect(textos).not.toContain("Ingresos");
    expect(textos).not.toContain("Editar lote");
    expect(textos).not.toContain("Cierre");
  });
  it("registros filtra por el lote", () => {
    const registros = accesosLote(base, false).flatMap((g) => g.items).find((i) => i.texto === "Registros");
    expect(registros?.href).toBe("/registros?lote=LOTE-2026-11-03-COBB-500");
  });
  it("título de la sección según la ruta", () => {
    expect(tituloSeccion(`${base}/control/preventa`)).toBe("Pesaje preventa");
    expect(tituloSeccion(`${base}/control/pesos`)).toBe("Peso semanal");
    expect(tituloSeccion(`${base}/ventas`)).toBe("Ventas");
    expect(tituloSeccion(`${base}/alimento`)).toBe("Bodega");
  });
});
