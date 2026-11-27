import { describe, expect, it } from "vitest";
import { curvaDeGenetica } from "@/lib/curva-referencia";

const filas = [
  { genetica: "ESTANDAR", edad_dias: 2 },
  { genetica: "Cobb 500", edad_dias: 4 },
  { genetica: "Cobb 500", edad_dias: 1 },
];

describe("curvaDeGenetica", () => {
  it("elige la genética exacta y la ordena por edad", () => {
    expect(curvaDeGenetica(filas, "Cobb 500").map((fila) => fila.edad_dias)).toEqual([1, 4]);
  });

  it("compara genética ignorando mayúsculas, espacios y guiones", () => {
    expect(curvaDeGenetica(filas, "cobb-500").map((fila) => fila.edad_dias)).toEqual([1, 4]);
  });

  it("usa ESTANDAR cuando no existe la genética solicitada", () => {
    expect(curvaDeGenetica(filas, "Ross 308").map((fila) => fila.genetica)).toEqual(["ESTANDAR"]);
  });

  it("devuelve vacío cuando no hay curva propia ni estándar", () => {
    expect(curvaDeGenetica([], "Cobb 500")).toEqual([]);
  });
});
