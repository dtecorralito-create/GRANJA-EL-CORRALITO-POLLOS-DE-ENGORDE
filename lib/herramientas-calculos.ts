import { curvaDeGenetica } from "@/lib/curva-referencia";

export const GRAMOS_POR_LIBRA = 453.59237;
export const LIBRAS_POR_BULTO = 100;

export type FilaCurva = { genetica: string; edad_dias: number; consumo_dia_lb: number | null; peso_lb?: number | null };

function interpolar(puntos: { dia: number; consumo: number }[], dia: number): number {
  if (!puntos.length) return 0;
  if (puntos.length === 1 || dia <= puntos[0].dia) return puntos[0].consumo;
  for (let i = 1; i < puntos.length; i += 1) {
    if (dia <= puntos[i].dia) {
      const a = puntos[i - 1];
      const b = puntos[i];
      return a.consumo + ((b.consumo - a.consumo) * (dia - a.dia)) / (b.dia - a.dia);
    }
  }
  const a = puntos[puntos.length - 2];
  const b = puntos[puntos.length - 1];
  return b.consumo + ((b.consumo - a.consumo) * (dia - b.dia)) / (b.dia - a.dia);
}

export function consumoEnDia(curva: FilaCurva[], genetica: string, dia: number): number {
  const seleccion = curvaDeGenetica(curva, genetica)
    .filter((fila) => fila.consumo_dia_lb !== null)
    .map((fila) => ({ dia: fila.edad_dias, consumo: Number(fila.consumo_dia_lb) }));
  return interpolar(seleccion, dia);
}

// Peso vivo esperado por ave (lb) según la curva de referencia, interpolado por día.
export function pesoEnDia(curva: FilaCurva[], genetica: string, dia: number): number {
  const seleccion = curvaDeGenetica(curva, genetica)
    .filter((fila) => fila.peso_lb !== null && fila.peso_lb !== undefined)
    .map((fila) => ({ dia: fila.edad_dias, consumo: Number(fila.peso_lb) }));
  return interpolar(seleccion, dia);
}

export function calcularPlanAlimento(curva: FilaCurva[], genetica: string, aves: number, diaInicio: number, dias: number, bultoLb = LIBRAS_POR_BULTO) {
  const cantidadAves = Math.max(0, Math.trunc(aves));
  const inicio = Math.max(1, Math.trunc(diaInicio));
  const totalDias = Math.max(0, Math.trunc(dias));
  const filas = Array.from({ length: totalDias }, (_, indice) => {
    const dia = inicio + indice;
    const gramosPorAve = consumoEnDia(curva, genetica, dia) * GRAMOS_POR_LIBRA;
    const totalLb = (gramosPorAve * cantidadAves) / GRAMOS_POR_LIBRA;
    const pesoLb = pesoEnDia(curva, genetica, dia);
    return { dia, gramosPorAve, totalLb, totalG: totalLb * GRAMOS_POR_LIBRA, pesoLb, pesoG: pesoLb * GRAMOS_POR_LIBRA };
  });
  const totalLb = filas.reduce((suma, fila) => suma + fila.totalLb, 0);
  return {
    gramosPorAveHoy: filas[0]?.gramosPorAve ?? 0,
    totalDiarioLb: filas[0]?.totalLb ?? 0,
    totalDiarioG: filas[0]?.totalG ?? 0,
    totalLb,
    totalG: totalLb * GRAMOS_POR_LIBRA,
    bultos: bultoLb > 0 ? totalLb / bultoLb : 0,
    filas,
  };
}

export type AvisoContable = { id: string; prioridad: "alta" | "media" | "info"; titulo: string; fecha?: string };

export function contarAvisos(avisos: AvisoContable[]): number {
  return avisos.length;
}

export function dentroDeRango(fechaISO: string, desdeISO: string, hastaISO: string): boolean {
  return fechaISO >= desdeISO && fechaISO <= hastaISO;
}
