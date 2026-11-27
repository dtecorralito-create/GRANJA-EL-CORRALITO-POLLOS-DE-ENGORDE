import { describe, expect, it } from "vitest";
import { validarParametros } from "@/lib/parametros-reglas";

describe("validarParametros", () => {
  it("acepta los valores predeterminados productivos", () => {
    const pares = [["MORT_SEM1_VERDE", 1], ["MORT_SEM1_ROJO", 1.5], ["VIAB_VERDE", 96], ["VIAB_ROJO", 94], ["DENS_MIN", 8], ["DENS_MAX", 10]];
    expect(validarParametros(pares.map(([nombre, valor]) => ({ nombre: String(nombre), valor: Number(valor) })))).toEqual([]);
  });
  it("rechaza valores negativos", () => {
    expect(validarParametros([{ nombre: "PRECIO_LB_DEFAULT", valor: -1 }])).toEqual(["PRECIO_LB_DEFAULT: el valor no puede ser negativo."]);
  });
  it("rechaza un par verde/rojo invertido", () => {
    expect(validarParametros([{ nombre: "ICA_VERDE", valor: 2.5 }, { nombre: "ICA_ROJO", valor: 2.4 }])).toContain("ICA: el valor verde debe ser menor que el rojo.");
  });
  it("valida el orden de viabilidad y ganancia", () => {
    expect(validarParametros([{ nombre: "VIAB_VERDE", valor: 90 }, { nombre: "VIAB_ROJO", valor: 95 }, { nombre: "GANANCIA_MIN_PCT", valor: 40 }, { nombre: "GANANCIA_MAX_PCT", valor: 20 }])).toHaveLength(2);
  });
  it("rechaza un valor vacío", () => {
    expect(validarParametros([{ nombre: "RENDIMIENTO_PCT", valor: null }])).toHaveLength(1);
  });
});
