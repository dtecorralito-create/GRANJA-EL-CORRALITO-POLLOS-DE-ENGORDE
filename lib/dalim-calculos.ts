export const GRAMOS_POR_LIBRA_DALIM = 453.59237;

export type FilaCurvaDalim = {
  genetica: string;
  edad_dias: number;
  peso_lb: number | null;
  consumo_dia_lb: number | null;
  consumo_acum_lb: number | null;
};

export function acumularConsumoReferencia(filas: FilaCurvaDalim[]) {
  const ordenadas = [...filas].sort((a, b) => a.genetica.localeCompare(b.genetica) || a.edad_dias - b.edad_dias);
  const totales = new Map<string, number>();
  return ordenadas.map((fila) => {
    const acumulado = (totales.get(fila.genetica) ?? 0) + Number(fila.consumo_dia_lb ?? 0);
    totales.set(fila.genetica, acumulado);
    return { ...fila, consumo_acum_lb: acumulado };
  });
}

export function interpolarReferencia(filas: FilaCurvaDalim[], genetica: string, edad: number) {
  const curva = filas.filter((fila) => fila.genetica === genetica).sort((a, b) => a.edad_dias - b.edad_dias);
  if (!curva.length) return null;
  const exacta = curva.find((fila) => fila.edad_dias === edad);
  if (exacta) return exacta;
  let anterior = curva[0];
  let siguiente = curva.at(-1)!;
  for (let indice = 1; indice < curva.length; indice += 1) {
    if (curva[indice].edad_dias >= edad) {
      anterior = curva[indice - 1];
      siguiente = curva[indice];
      break;
    }
  }
  const proporcion = (edad - anterior.edad_dias) / (siguiente.edad_dias - anterior.edad_dias || 1);
  const interpola = (a: number | null, b: number | null) => a == null || b == null ? null : a + (b - a) * proporcion;
  return {
    genetica,
    edad_dias: edad,
    peso_lb: interpola(anterior.peso_lb, siguiente.peso_lb),
    consumo_dia_lb: interpola(anterior.consumo_dia_lb, siguiente.consumo_dia_lb),
    consumo_acum_lb: interpola(anterior.consumo_acum_lb, siguiente.consumo_acum_lb),
  };
}

export function calcularPlanAlimento(filas: FilaCurvaDalim[], genetica: string, edad: number, diasObjetivo: number, avesVivas: number, bultoLb: number) {
  const tabla = Array.from({ length: Math.max(0, diasObjetivo) }, (_, indice) => {
    const dia = indice + 1;
    const referencia = interpolarReferencia(filas, genetica, dia);
    const consumoAveLb = referencia?.consumo_dia_lb ?? 0;
    return { dia, referencia, consumoAveLb, totalLb: consumoAveLb * avesVivas };
  });
  const hoy = tabla.find((fila) => fila.dia === edad);
  const faltanteLb = tabla.filter((fila) => fila.dia >= edad).reduce((suma, fila) => suma + fila.totalLb, 0);
  return {
    tabla,
    hoy,
    pesoHoyLb: interpolarReferencia(filas, genetica, edad)?.peso_lb ?? null,
    pesoSacrificioLb: interpolarReferencia(filas, genetica, diasObjetivo)?.peso_lb ?? null,
    librasEsperadasSacrificio: (interpolarReferencia(filas, genetica, diasObjetivo)?.peso_lb ?? 0) * avesVivas,
    faltanteLb,
    faltanteBultos: bultoLb > 0 ? faltanteLb / bultoLb : 0,
  };
}

export function curvaSemilla(genetica: string) {
  const anclasPeso = [[0, 42], [7, 185], [14, 465], [21, 943], [28, 1524], [35, 2191], [42, 2857], [49, 3474]];
  const anclasConsumo = [[0, 10], [7, 35], [14, 80], [21, 125], [28, 165], [35, 195], [42, 215], [49, 225]];
  const valor = (anclas: number[][], dia: number) => {
    const indice = anclas.findIndex(([edad]) => edad >= dia);
    const superior = indice < 0 ? anclas.length - 1 : indice;
    const inferior = Math.max(0, superior - 1);
    const [d0, v0] = anclas[inferior];
    const [d1, v1] = anclas[superior];
    return v0 + (v1 - v0) * ((dia - d0) / (d1 - d0 || 1));
  };
  let acumuladoLb = 0;
  return Array.from({ length: 50 }, (_, edad_dias) => {
    const consumo_dia_lb = valor(anclasConsumo, edad_dias) / GRAMOS_POR_LIBRA_DALIM;
    acumuladoLb += consumo_dia_lb;
    return {
      genetica,
      edad_dias,
      peso_lb: valor(anclasPeso, edad_dias) / GRAMOS_POR_LIBRA_DALIM,
      consumo_dia_lb,
      consumo_acum_lb: acumuladoLb,
    };
  });
}
