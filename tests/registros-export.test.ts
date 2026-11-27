import { describe, expect, it } from "vitest";
import { agruparYSubtotalizar, crearCsvRegistros, type RegistroExportable } from "@/lib/registros-export-logica";

const base: RegistroExportable[] = [
  { tipo: "Baja", id: "1", lote: "L1", fecha: "2026-11-01", autor: "Ana", resumen: "2 aves", datos: { aves: 2 } },
  { tipo: "Venta", id: "2", lote: "L1", fecha: "2026-11-02", autor: "Ana", resumen: "Venta", datos: { aves: 3, lb: 15, usd: 30, peso_pesado_lb: 15 } },
  { tipo: "Peso", id: "3", lote: "L1", fecha: "2026-11-03", autor: "Ana", resumen: "Peso", datos: { peso_prom_lb: 2.5 } },
];

describe("exportación de registros", () => {
  it("agrupa y calcula subtotales productivos y monetarios según el rol", () => {
    expect(agruparYSubtotalizar(base, false)).toEqual([
      { tipo: "Baja", registros: 1, aves: 2, lb: 0, usd: 0, promedioLb: null },
      { tipo: "Venta", registros: 1, aves: 3, lb: 15, usd: 0, promedioLb: null },
      { tipo: "Peso", registros: 1, aves: 0, lb: 0, usd: 0, promedioLb: 2.5 },
    ]);
  });

  it("genera CSV separado por punto y coma con BOM y excluye importes al operario", () => {
    const csv = crearCsvRegistros(base, false);
    expect(csv.startsWith("\uFEFFLote;Tipo;Fecha;Autor")).toBe(true);
    expect(csv).not.toContain("usd");
    expect(csv).not.toContain("30");
  });

  it("escapa comillas y separadores dentro de celdas", () => {
    const csv = crearCsvRegistros([{ ...base[0], datos: { detalle: "baja; motivo \"otro\"" } }], true);
    expect(csv).toContain('"baja; motivo ""otro"""');
  });
});
