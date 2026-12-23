import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const estilos = readFileSync("app/globals.css", "utf8");

describe("tema V2 del Corralito", () => {
  it("usa el fondo gris claro y elimina el efecto de cristal", () => {
    expect(estilos).toContain("--fondo:#f3f4f6");
    expect(estilos).not.toMatch(/backdrop(?:-filter|-blur)/i);
    expect(estilos).not.toMatch(/rgba\(255,255,255/i);
    expect(estilos).not.toMatch(/rgba\(15,23,42/i);
  });

  it("marca el enlace activo con fondo verde claro y texto esmeralda", () => {
    expect(estilos).toMatch(/\.app-nav-link:hover,\.app-nav-link\.activa\{color:var\(--color-emerald-700\);background:var\(--color-emerald-50\)\}/);
  });

  it("define el lateral blanco de 240 píxeles en escritorio", () => {
    expect(estilos).toMatch(/\.app-sidebar\{[^}]*width:240px[^}]*background:var\(--card\)/);
    expect(estilos).toContain("--card:#fff");
  });
});
