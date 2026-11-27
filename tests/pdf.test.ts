import { describe, expect, it } from "vitest";
import { formatearValorPdf } from "@/lib/pdf-tablas";

describe("formato de tablas PDF", () => {
  it("formatea dinero con dos decimales", () => {
    expect(formatearValorPdf("Total USD", 5)).toBe("$5.00");
  });

  it("formatea libras con dos decimales", () => {
    expect(formatearValorPdf("Peso lb", 2.5)).toBe("2.50 lb");
  });

  it("formatea porcentajes con dos decimales", () => {
    expect(formatearValorPdf("Mortalidad %", 4)).toBe("4.00 %");
  });

  it("muestra raya para valores ausentes", () => {
    expect(formatearValorPdf("Importe", null)).toBe("—");
  });
});
