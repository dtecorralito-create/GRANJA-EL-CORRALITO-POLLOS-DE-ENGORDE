import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GRUPOS_MAS, gruposMas, principalActivo } from "@/lib/nav-general";
import { accesosRegistrar } from "@/lib/nav-lote";
import { nombrePantalla } from "@/lib/pantallas";

const rutas = (admin: boolean, esSuper: boolean) => gruposMas(admin, esSuper).flatMap((g) => g.items.map((i) => i.href)).sort();
const operario = ["/apariencia", "/avisos", "/calculadora", "/diario", "/guias", "/informes", "/registros"];
const admin = [...operario, "/capital", "/gastos", "/kardex", "/parametros", "/simulador", "/usuarios"].sort();

describe("menú general", () => {
  it("cada usuario conserva todos sus accesos y no ve los ajenos", () => {
    expect(rutas(false, false)).toEqual(operario);
    expect(rutas(true, false)).toEqual(admin);
    expect(rutas(true, true)).toEqual([...admin, "/auditoria", "/calculadora/inversion", "/notificaciones"].sort());
    expect(rutas(false, true)).toEqual(operario);
  });

  it("cada enlace lleva a una pantalla que existe y tiene nombre en la auditoría", () => {
    for (const { href } of GRUPOS_MAS.flatMap((g) => g.items)) {
      expect(existsSync(`app${href}/page.tsx`), href).toBe(true);
      expect(nombrePantalla(href), href).not.toBe(href);
    }
  });

  it("marca el botón principal según la pantalla", () => {
    expect(principalActivo("/")).toBe("inicio");
    expect(principalActivo("/lotes")).toBe("lotes");
    expect(principalActivo("/lotes/LOTE-1/ventas")).toBe("lotes");
    expect(principalActivo("/ventas")).toBe("ventas");
    expect(principalActivo("/kardex")).toBe("mas");
  });
});

describe("botón Registrar", () => {
  const base = "/lotes/LOTE-1";
  it("el operario no ve dinero", () => {
    expect(accesosRegistrar(base, false).map((i) => i.texto)).toEqual(["Alimento del día", "Bajas", "Peso semanal", "Venta", "Pesaje preventa", "Tratamiento", "Bodega"]);
  });
  it("el admin también registra gastos e ingresos, y cada pantalla existe", () => {
    const items = accesosRegistrar(base, true);
    expect(items.map((i) => i.texto)).toEqual(expect.arrayContaining(["Gasto", "Ingreso extra"]));
    for (const i of items) expect(existsSync(`app${i.href.replace("LOTE-1", "[id]")}/page.tsx`), i.href).toBe(true);
  });
});
