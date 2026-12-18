export const TIPOS_ALIMENTO = ["Preinicial", "Inicial", "Crecimiento", "Engorde", "Finalizador", "Maíz quebrado"] as const;
export const LIBRAS_POR_BULTO = 100;
export const GRAMOS_POR_LIBRA = 453.59237;

export function planAlimento(consumoGramosPorAve: number, avesVivas: number, bultoLb = LIBRAS_POR_BULTO) {
  const totalLb = Math.max(0, consumoGramosPorAve) * Math.max(0, avesVivas) / GRAMOS_POR_LIBRA;
  return { gramosPorAve: Math.max(0, consumoGramosPorAve), totalLb, bultos: bultoLb > 0 ? totalLb / bultoLb : 0 };
}

export function librasDesdeCantidad(cantidad: number, unidad: "lb" | "bulto") {
  return Math.max(0, cantidad) * (unidad === "bulto" ? LIBRAS_POR_BULTO : 1);
}
