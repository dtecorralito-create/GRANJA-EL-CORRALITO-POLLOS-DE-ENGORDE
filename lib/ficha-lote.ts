import { edadLote, etapas, etapaDeDia, PARAMETROS_ETAPA, type ParametrosEtapa } from "@/lib/lotes";

export const GRAMOS_POR_LIBRA = 453.59237;

export function fechaISO(diasAntes: number, hoy: string): string {
  const [anio, mes, dia] = hoy.split("-").map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia - diasAntes)).toISOString().slice(0, 10);
}

export function ultimosSieteDias(hoy: string) {
  return Array.from({ length: 7 }, (_, indice) => fechaISO(6 - indice, hoy));
}

export function prepararConsumoSemanal(
  filas: { fecha: string; consumo_alimento_lb: number | null }[],
  hoy: string,
) {
  const porFecha = new Map<string, number>();
  for (const fila of filas) {
    porFecha.set(fila.fecha, (porFecha.get(fila.fecha) ?? 0) + Number(fila.consumo_alimento_lb ?? 0));
  }
  return ultimosSieteDias(hoy).map((fecha) => ({
    fecha,
    etiqueta: fecha.slice(5).replace("-", "/"),
    alimento: Number((porFecha.get(fecha) ?? 0).toFixed(2)),
  }));
}

// Cada fila es un ave: num_ave es su número de orden (1, 2, 3…), nunca una cantidad.
export function prepararBajasSemanales(filas: { fecha: string }[], hoy: string) {
  const porFecha = new Map<string, number>();
  for (const fila of filas) porFecha.set(fila.fecha, (porFecha.get(fila.fecha) ?? 0) + 1);
  return ultimosSieteDias(hoy).map((fecha) => ({ fecha, bajas: porFecha.get(fecha) ?? 0 }));
}

export function datosEtapa(fechaIngreso: string, fechaRef: string, diasObjetivo: number, parametros: ParametrosEtapa = {}) {
  const dia = edadLote(fechaIngreso, fechaRef);
  const actual = etapaDeDia(dia, diasObjetivo, parametros);
  const tramos = etapas(diasObjetivo, parametros);
  const indice = tramos.findIndex((tramo) => tramo.etapa === actual);
  const siguiente = tramos[indice + 1];
  return {
    dia,
    etapa: actual,
    diasObjetivo,
    faltan: Math.max(0, diasObjetivo - dia),
    siguiente: siguiente ? { etapa: siguiente.etapa, enDias: Math.max(0, siguiente.desde - dia) } : null,
    avance: Math.min(100, Math.max(0, (dia / diasObjetivo) * 100)),
    tramos: tramos.map((tramo) => ({ ...tramo, ancho: Math.max(0, ((tramo.hasta - tramo.desde + 1) / diasObjetivo) * 100) })),
  };
}

export function porcentaje(parte: number, total: number) {
  return total > 0 ? (parte / total) * 100 : 0;
}

export function parametrosEtapaDesdeFilas(filas: { nombre: string; valor: number | null }[]): ParametrosEtapa {
  const valores = Object.fromEntries(filas.map((fila) => [fila.nombre, Number(fila.valor)]));
  return {
    preinicialHasta: valores.DIAS_PREINICIAL ?? PARAMETROS_ETAPA.preinicialHasta,
    inicialHasta: valores.DIAS_INICIAL ?? PARAMETROS_ETAPA.inicialHasta,
    diasFinalizador: valores.DIAS_FINALIZADOR ?? PARAMETROS_ETAPA.diasFinalizador,
  };
}
