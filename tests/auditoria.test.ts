import { describe, expect, it } from "vitest";
import { cambiosDeFila, csvAuditoria, nombreTabla } from "@/lib/auditoria";

describe("auditoría", () => {
  it("una modificación muestra solo los campos que cambiaron", () => {
    const cambios = cambiosDeFila({ antes: { nombre: "Ana", rol: "operario", created_at: "x" }, despues: { nombre: "Ana", rol: "admin", created_at: "y" } });
    expect(cambios).toEqual([{ campo: "rol", antes: "operario", despues: "admin" }]);
  });
  it("una creación muestra los valores nuevos", () => {
    const cambios = cambiosDeFila({ antes: null, despues: { aves: 25, cliente: null } });
    expect(cambios).toEqual([{ campo: "aves", antes: "—", despues: "25" }]);
  });
  it("un borrado muestra los valores que tenía", () => {
    expect(cambiosDeFila({ antes: { aves: 3 }, despues: null })).toEqual([{ campo: "aves", antes: "3", despues: "—" }]);
  });
  it("nombres de módulo en español", () => {
    expect(nombreTabla("pagos_venta")).toBe("Cobros");
    expect(nombreTabla("otra")).toBe("otra");
  });
  it("CSV con BOM, punto y coma y comillas escapadas", () => {
    const csv = csvAuditoria([{ id: 1, fecha: "2026-11-28", correo: "a@b.c", nombre: 'Ana "A"', accion: "Creó", tabla: "bajas", id_registro: "B-1", antes: null, despues: { aves: 2 } }]);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain('"Ana ""A""";"a@b.c";"Creó";"Bajas";"B-1";"aves: — → 2"');
  });
});
