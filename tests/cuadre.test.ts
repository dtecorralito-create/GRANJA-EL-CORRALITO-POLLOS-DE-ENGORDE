import { describe, expect, it } from "vitest";
import { dineroDelLote, estadoGeneral, estadoParte, leerAves, leerMonto, textoDiferencia } from "@/lib/cuadre";
import { estadosVenta, filtrarVentas, totalesVentas } from "@/lib/ventas-lista";

const v = (x: object) => ({ id_lote: "A", estado_venta: "Autorizada", entregado: true, tipo_producto: "Vivo", aves_vendidas: 1, peso_pesado_lb: 6, ingreso_usd: 10, saldo_usd: 0, ...x });
const ventas = [v({}), v({ saldo_usd: 4.1, ingreso_usd: 20.2, tipo_producto: "Procesado" }), v({ estado_venta: "Progreso", entregado: false, ingreso_usd: 7, saldo_usd: 7 }), v({ estado_venta: "Anulada", ingreso_usd: 500, saldo_usd: 500 }), v({ id_lote: "B", ingreso_usd: 99, tipo_producto: null })];

describe("cuadre", () => {
  it("lo cobrado descuenta saldos y deja fuera anuladas, por autorizar y otros lotes", () => {
    expect(dineroDelLote(ventas, "A")).toEqual({ vendido: 30.2, deben: 4.1, cobrado: 26.1, porAutorizar: { ventas: 1, aves: 1, monto: 7 } });
    expect(dineroDelLote([], "A").cobrado).toBe(0);
  });
  it("sin contar, cuadrado, falta, sobra y conteo vencido", () => {
    expect(estadoParte(10, undefined)).toBe("Por cuadrar");
    expect(estadoParte(10, { esperado: 10, diferencia: 0 })).toBe("Cuadrado");
    expect(estadoParte(10, { esperado: 10, diferencia: -2 })).toBe("Descuadre");
    expect(estadoParte(9, { esperado: 10, diferencia: 0 })).toBe("Por cuadrar");
    expect(estadoGeneral(["Cuadrado", "Por cuadrar"])).toBe("Por cuadrar");
    expect(estadoGeneral(["Por cuadrar", "Descuadre"])).toBe("Descuadre");
    expect(estadoGeneral(["Cuadrado", "Cuadrado"])).toBe("Cuadrado");
  });
  it("explica la diferencia", () => {
    expect(["Aves", "Dinero"].map((p) => textoDiferencia(p as "Aves", 0))).toEqual(["Cuadra", "Cuadra"]);
    expect(textoDiferencia("Aves", -1)).toBe("Falta 1 ave");
    expect(textoDiferencia("Aves", 3)).toBe("Sobran 3 aves");
    expect(textoDiferencia("Dinero", 1939.55 - 1944.55)).toBe("Faltan $5.00");
  });
  it("entiende lo escrito a mano", () => {
    expect(["1,944.55", "1944.55", "12,5", "$ 30", "", "0"].map(leerMonto)).toEqual([1944.55, 1944.55, 12.5, 30, null, 0]);
    expect(["abc", "1.005", "-3", "1,2,3"].map(leerMonto).every(Number.isNaN)).toBe(true);
    expect([" 46 ", "1,200", ""].map(leerAves)).toEqual([46, 1200, null]);
    expect(leerAves("4.5")).toBeNaN();
  });
});

describe("lista de ventas", () => {
  it("filtra por tipo, lote y estado; sin tipo guardado cuenta como vivo", () => {
    expect(filtrarVentas(ventas, {})).toHaveLength(5);
    expect(filtrarVentas(ventas, { tipo: "Procesado" })).toHaveLength(1);
    expect(filtrarVentas(ventas, { tipo: "Vivo", lote: "B" })).toHaveLength(1);
    expect(["Por autorizar", "Por entregar", "Deben", "Pagadas", "Anuladas"].map((estado) => filtrarVentas(ventas, { estado }).length)).toEqual([1, 1, 2, 2, 1]);
  });
  it("las anuladas no suman", () => {
    expect(totalesVentas(ventas)).toEqual({ ventas: 4, anuladas: 1, aves: 4, libras: 24, total: 136.2, saldo: 11.1 });
  });
  it("el operario no filtra por dinero", () => expect(estadosVenta(false)).toEqual(["Todas", "Por entregar", "Anuladas"]));
});
