import { describe, expect, it } from "vitest";
import { contraste, cssTema, leerApariencia, TEMAS, tamanoLetraValido, variablesTema } from "@/lib/tema";

const pasos = ["00", "33", "66", "99", "cc", "ff"];
const colores = pasos.flatMap((r) => pasos.flatMap((g) => pasos.map((b) => `#${r}${g}${b}`)));

function peorContraste(fondo: string, principal: string) {
  const v = variablesTema({ fondo, principal });
  const superficies = [v.fondo, v.card, v["color-gray-50"], v["color-gray-100"]];
  const pares: [string, string][] = [[v["primary-foreground"], v.primary]];
  for (const s of superficies) {
    for (const n of [500, 600, 700, 800, 900, 950]) pares.push([v[`color-gray-${n}`], s]);
    for (const n of [700, 800, 900, 950]) for (const c of ["emerald", "green", "red", "amber", "rose", "blue", "indigo"]) pares.push([v[`color-${c}-${n}`], s]);
  }
  for (const c of ["emerald", "green", "red", "amber", "rose", "sky", "blue", "indigo"]) {
    for (const f of [50, 100]) for (const n of [700, 800, 900, 950]) pares.push([v[`color-${c}-${n}`], v[`color-${c}-${f}`]]);
  }
  for (const f of [50, 100]) pares.push([v["color-gray-900"], v[`color-emerald-${f}`]]);
  return Math.min(...pares.map(([a, b]) => contraste(a, b)));
}

describe("tema de colores", () => {
  it("todo texto se lee en los temas listos", () => {
    for (const t of TEMAS) expect(peorContraste(t.fondo, t.principal), t.nombre).toBeGreaterThanOrEqual(4.5);
  });

  it("todo texto se lee con cualquier color libre", () => {
    const principales = ["#000000", "#ffffff", "#ffff00", "#ff0000", "#0000ff", "#808080", "#00ff66"];
    let peor = { c: 99, par: "" };
    for (const fondo of colores) for (const p of principales) {
      const c = peorContraste(fondo, p);
      if (c < peor.c) peor = { c, par: `${fondo} ${p}` };
    }
    expect(peor.c, peor.par).toBeGreaterThanOrEqual(4.5);
  }, 60000);

  it("sin colores guardados o con valores inválidos deja los originales", () => {
    expect(cssTema(null)).toBe("");
    expect(cssTema({ fondo: "red;}", principal: "#000000" })).toBe("");
    expect(leerApariencia({ fondo: null, principal: null })).toBeNull();
    expect(leerApariencia({ fondo: "#ffffff", principal: "</style>" })).toBeNull();
  });

  it("solo acepta los tamaños de letra previstos", () => {
    expect(tamanoLetraValido("125")).toBe("125");
    expect(tamanoLetraValido("900")).toBe("100");
    expect(tamanoLetraValido(undefined)).toBe("100");
  });
});
