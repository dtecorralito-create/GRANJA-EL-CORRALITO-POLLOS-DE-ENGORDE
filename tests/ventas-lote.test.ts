import { describe, expect, it } from "vitest";
import { totalVentasSeleccionadas, validarAvesSeleccionadas } from "@/lib/ventas-lote";

describe("ventas seleccionadas", () => {
  it("suma ingresos a centavos", () => expect(totalVentasSeleccionadas([{ aves_vendidas: 2, ingreso_usd: 4.125 }, { aves_vendidas: 1, ingreso_usd: 3 }])).toBe(7.13));
  it("valida la suma de aves contra vivas", () => expect(validarAvesSeleccionadas([{ aves_vendidas: 2, ingreso_usd: 4 }, { aves_vendidas: 1, ingreso_usd: 3 }], 3)).toBe(true));
  it("rechaza si las aves superan las vivas", () => expect(validarAvesSeleccionadas([{ aves_vendidas: 4, ingreso_usd: 4 }], 3)).toBe(false));
});
