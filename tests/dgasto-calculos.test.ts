import { describe, expect, it } from "vitest";
import { agruparEgresosPorCategoria, calcularTotalGasto, repartirGasto } from "@/lib/dgasto-calculos";
describe("repartirGasto", () => {
 it("reparte por aves vivas y ajusta el último centavo", () => { const resultado=repartirGasto(100,[{id_lote:"A",aves_vivas:2},{id_lote:"B",aves_vivas:1}]); expect(resultado.map((parte)=>parte.monto)).toEqual([66.67,33.33]); expect(resultado[0].porcentaje).toBeCloseTo(200/3); expect(resultado[1].porcentaje).toBeCloseTo(100/3); });
 it("ofrece partes iguales", () => { expect(repartirGasto(10,[{id_lote:"A",aves_vivas:1},{id_lote:"B",aves_vivas:99}],"partes_iguales").map((p)=>p.monto)).toEqual([5,5]); });
 it("no reparte si no hay lotes activos", () => { expect(repartirGasto(10,[])).toEqual([]); });
});
describe("cálculo y resumen de egresos", () => {
 it("usa total manual o cantidad por precio", () => { expect(calcularTotalGasto(3,2,0)).toBe(6); expect(calcularTotalGasto(3,2,7)).toBe(7); });
 it("agrupa montos y porcentajes por categoría", () => { expect(agruparEgresosPorCategoria([{categoria:"Agua",monto:25},{categoria:"Agua",monto:25},{categoria:"Otros",monto:50}])).toEqual([{categoria:"Agua",monto:50,porcentaje:50},{categoria:"Otros",monto:50,porcentaje:50}]); });
});
