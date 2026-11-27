import { describe, expect, it } from "vitest";
import { calcularTotalIngreso, resumirIngresosExtra } from "@/lib/ingresos-calculos";

describe("cálculos de ingresos extra", () => {
  it("calcula cantidad por precio y redondea a centavos", () => {
    expect(calcularTotalIngreso(3, 1.335)).toBe(4.01);
  });

  it("usa el total manual cuando es mayor que cero", () => {
    expect(calcularTotalIngreso(3, 2, 5.555)).toBe(5.56);
  });

  it("resume el total y los ingresos por cobrar", () => {
    expect(resumirIngresosExtra([{ total: 8.5, pagado: true }, { total: 3.25, pagado: false }])).toEqual({ total: 11.75, porCobrar: 3.25 });
  });
});
