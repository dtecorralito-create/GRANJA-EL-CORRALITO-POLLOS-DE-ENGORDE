import type { FilaReporte } from "@/lib/db/tipos-reportes";

export function csvReporte(columnas: string[], filas: FilaReporte[]) {
  const escapar = (valor: unknown) => `"${String(valor ?? "").replaceAll('"', '""')}"`;
  return `\uFEFF${[columnas, ...filas.map((fila) => columnas.map((columna) => fila[columna] ?? ""))].map((fila) => fila.map(escapar).join(";")).join("\r\n")}`;
}

export function indicadoresComparacion(lotes: { id: string; estado: string; aves: number; vivas: number; bajas: number; peso: number | null; alimento: number; ventas: number }[]) {
  return lotes.map((lote) => ({ ...lote, mortalidadPct: lote.aves > 0 ? (lote.bajas / lote.aves) * 100 : 0, viabilidadPct: lote.aves > 0 ? (lote.vivas / lote.aves) * 100 : 0, ica: lote.peso && lote.vivas ? lote.alimento / (lote.peso * lote.vivas) : null }));
}

