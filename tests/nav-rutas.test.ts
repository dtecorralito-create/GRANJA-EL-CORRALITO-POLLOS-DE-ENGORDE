import { describe, expect, it } from "vitest";
import { seccionLoteDesdeRuta } from "@/lib/a-nav-rutas";

describe("seccionLoteDesdeRuta", () => {
  it("activa ventas dentro del lote", () => expect(seccionLoteDesdeRuta("/lotes/L1/ventas")).toBe("Ventas"));
  it("activa gastos", () => expect(seccionLoteDesdeRuta("/lotes/L1/gastos")).toBe("Gastos"));
  it("activa ingresos", () => expect(seccionLoteDesdeRuta("/lotes/L1/ingresos")).toBe("Ingresos"));
  it("activa control en sus pesta?as", () => expect(seccionLoteDesdeRuta("/lotes/L1/control/pesos")).toBe("Control"));
  it("activa gesti?n en resumen", () => expect(seccionLoteDesdeRuta("/lotes/L1/resumen")).toBe("Gesti?n"));
});
