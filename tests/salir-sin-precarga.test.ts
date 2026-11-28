import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Un <Link href="/salir"> se precarga en producción y cierra la sesión sin que el usuario lo toque.
function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) return archivos(ruta);
    return ruta.endsWith(".tsx") ? [ruta] : [];
  });
}

describe("cerrar sesión", () => {
  it("ningún Link apunta a /salir", () => {
    const culpables = [...archivos("app"), ...archivos("components")].filter((ruta) =>
      /<Link[^>]*href=["'{`]+\/salir/.test(readFileSync(ruta, "utf8")),
    );
    expect(culpables).toEqual([]);
  });
});
