export type FilaRegistro = { tipo: string; id: string; id_lote: string | null; fecha: string; autor: string | null; resumen: string; monto_usd?: number | null };

/** Normaliza el JSON heterogéneo de las vistas v_registros_* para la UI. */
export function normalizarRegistros(filas: Record<string, unknown>[]): FilaRegistro[] {
  return filas.map((fila) => ({
    tipo: String(fila.tipo ?? ""),
    id: String(fila.id ?? ""),
    id_lote: typeof fila.id_lote === "string" ? fila.id_lote : null,
    fecha: String(fila.fecha ?? ""),
    autor: typeof fila.autor === "string" ? fila.autor : null,
    // Redondea números largos del resumen (ej.: 5.507147309378242 lb → 5.51 lb).
    resumen: String(fila.resumen ?? "").replace(/\d+\.\d{3,}/g, (n) => Number(n).toFixed(2)),
    ...(typeof fila.monto_usd === "number" || fila.monto_usd === null ? { monto_usd: fila.monto_usd as number | null } : {}),
  }));
}

const simple = (texto: unknown) => String(texto ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Busca sin importar mayúsculas ni tildes. Con varias palabras, deben aparecer todas.
export function coincideBusqueda(busqueda: string, valores: unknown[]): boolean {
  const texto = valores.map(simple).join(" ");
  return simple(busqueda).split(/\s+/).every((palabra) => texto.includes(palabra));
}
