export type FilaRegistro = { tipo: string; id: string; id_lote: string | null; fecha: string; autor: string | null; resumen: string; monto_usd?: number | null };

/** Normaliza el JSON heterogéneo de las vistas v_registros_* para la UI. */
export function normalizarRegistros(filas: Record<string, unknown>[]): FilaRegistro[] {
  return filas.map((fila) => ({
    tipo: String(fila.tipo ?? ""),
    id: String(fila.id ?? ""),
    id_lote: typeof fila.id_lote === "string" ? fila.id_lote : null,
    fecha: String(fila.fecha ?? ""),
    autor: typeof fila.autor === "string" ? fila.autor : null,
    resumen: String(fila.resumen ?? ""),
    ...(typeof fila.monto_usd === "number" || fila.monto_usd === null ? { monto_usd: fila.monto_usd as number | null } : {}),
  }));
}
