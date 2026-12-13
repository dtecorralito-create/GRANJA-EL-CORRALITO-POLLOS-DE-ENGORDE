import { describe, expect, it } from "vitest";
import { crearPdfTabular } from "@/lib/pdf-tablas";

describe("PDF del resumen completo", () => {
  it("arma varias secciones con tablas y numera las páginas", () => {
    const { tabla, seccion, finalizar } = crearPdfTabular({ titulo: "Resumen del lote", lote: "LOTE-PRUEBA", galpon: "Galpón 1", fechas: "2026-11-03 a activo" }, false);
    for (let i = 1; i <= 8; i++) {
      seccion(`Sección ${i}`, "Descripción de prueba");
      tabla(["Indicador", "Valor"], Array.from({ length: 12 }, (_, j) => [`Dato ${j + 1}`, `${(j * 1.5).toFixed(2)}`]));
    }
    const pdf = finalizar();
    expect(pdf.getNumberOfPages()).toBeGreaterThan(1);
    expect(pdf.output("arraybuffer").byteLength).toBeGreaterThan(5000);
  });
});
