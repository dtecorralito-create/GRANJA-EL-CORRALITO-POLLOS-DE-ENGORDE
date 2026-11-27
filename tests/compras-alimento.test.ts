import { describe, expect, it } from "vitest";
import { calcularCompra, saldoBodega } from "@/lib/compras-alimento";

describe("compras y saldo de bodega", () => {
  it("deriva libras y costo por libra desde bultos y costo total", () => { expect(calcularCompra(2, "bulto", 80)).toEqual({ cantidadLb: 200, costoLb: 0.4 }); });
  it("calcula saldo como compras menos entregas", () => { expect(saldoBodega([100, 50], [20, 15])).toBe(115); });
});
