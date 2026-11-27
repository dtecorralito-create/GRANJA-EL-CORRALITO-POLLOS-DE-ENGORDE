import { describe, expect, it } from "vitest";

function luminancia(hex: string): number {
  const canales = hex.match(/[\da-f]{2}/gi)?.map((canal) => parseInt(canal, 16) / 255) ?? [];
  const lineales = canales.map((canal) => canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lineales[0] + 0.7152 * lineales[1] + 0.0722 * lineales[2];
}

function contraste(primerColor: string, segundoColor: string): number {
  const valores = [luminancia(primerColor), luminancia(segundoColor)].sort((a, b) => b - a);
  return (valores[0] + 0.05) / (valores[1] + 0.05);
}

describe("contraste del texto global", () => {
  it("el texto secundario global cumple AA sobre tarjetas claras", () => {
    expect(contraste("#475569", "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });

  it("el texto principal cumple AA sobre tarjetas claras", () => {
    expect(contraste("#172033", "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });

  it("el texto de navegación cumple AA sobre fondo oscuro", () => {
    expect(contraste("#cbd5e1", "#0f172a")).toBeGreaterThanOrEqual(4.5);
  });
});
