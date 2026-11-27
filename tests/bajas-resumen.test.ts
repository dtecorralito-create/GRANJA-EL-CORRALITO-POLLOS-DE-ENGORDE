import { describe, expect, it } from "vitest";
import { resumirBajas } from "@/lib/bajas-resumen";

describe("resumirBajas", () => {
  it("calcula total, porcentaje y motivos", () => {
    const r = resumirBajas([{ fecha: "2026-11-25", motivo: "Calor" }, { fecha: "2026-11-25", motivo: "Calor" }, { fecha: "2026-11-26", motivo: "Frío" }], 100);
    expect(r.total).toBe(3);
    expect(r.porcentaje).toBe(3);
    expect(r.porMotivo).toEqual([{ motivo: "Calor", cantidad: 2 }, { motivo: "Frío", cantidad: 1 }]);
  });
  it("agrupa semanas desde el lunes", () => {
    const r = resumirBajas([{ fecha: "2026-11-22", motivo: "Calor" }, { fecha: "2026-11-23", motivo: "Calor" }], 10);
    expect(r.porSemana).toEqual([{ inicio: "2026-11-23", cantidad: 1 }, { inicio: "2026-11-16", cantidad: 1 }]);
  });
  it("devuelve cero por ciento sin aves iniciales", () => {
    expect(resumirBajas([], 0).porcentaje).toBe(0);
  });
});
