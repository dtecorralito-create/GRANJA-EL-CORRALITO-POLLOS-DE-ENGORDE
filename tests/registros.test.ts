import { describe, expect, it } from "vitest";
import { normalizarRegistros } from "@/lib/registros";

describe("normalizarRegistros", () => {
  it("normaliza campos y conserva monto solo si viene", () => {
    expect(normalizarRegistros([{ tipo: "Gasto", id: 7, fecha: "2026-11-26", resumen: "Compra", monto_usd: 4 }])).toEqual([{ tipo: "Gasto", id: "7", id_lote: null, fecha: "2026-11-26", autor: null, resumen: "Compra", monto_usd: 4 }]);
  });
});
