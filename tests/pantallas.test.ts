import { describe, expect, it } from "vitest";
import { nombrePantalla } from "@/lib/pantallas";

describe("nombres de pantalla para la auditoría", () => {
  it("pantallas generales", () => {
    expect(nombrePantalla("/")).toBe("Inicio");
    expect(nombrePantalla("/kardex")).toBe("Kárdex");
    expect(nombrePantalla("/lotes/nuevo")).toBe("Nuevo lote");
  });
  it("pantallas de un lote", () => {
    expect(nombrePantalla("/lotes/LOTE-2026-11-03-COBB-500")).toBe("Lote LOTE-2026-11-03-COBB-500 › Ficha");
    expect(nombrePantalla("/lotes/LOTE-2026-11-03-COBB-500/control/alimentacion")).toBe("Lote LOTE-2026-11-03-COBB-500 › Alimentación");
  });
  it("detalle de un registro", () => {
    expect(nombrePantalla("/registros/peso/C-119")).toBe("Registros › detalle de peso");
  });
  it("incluye los filtros consultados", () => {
    expect(nombrePantalla("/registros?lote=LOTE-1&tipo=Diario&desde=")).toBe("Registros (lote: LOTE-1, tipo: Diario)");
  });
  it("ruta desconocida se muestra tal cual", () => {
    expect(nombrePantalla("/otra")).toBe("/otra");
  });
});
