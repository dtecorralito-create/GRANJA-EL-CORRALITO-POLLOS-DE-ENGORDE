import type { MovimientoCaja } from "@/lib/db/tipos-finanzas";

export type FilaKardex = MovimientoCaja & { saldo: number };

export function construirKardex(movimientos: MovimientoCaja[]): FilaKardex[] {
  let saldo = 0;
  return [...movimientos]
    .filter((m) => Number.isFinite(m.monto) && m.monto > 0)
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.concepto.localeCompare(b.concepto))
    .map((m) => {
      saldo += m.tipo === "Ingreso" ? m.monto : -m.monto;
      return { ...m, saldo: Math.round((saldo + Number.EPSILON) * 100) / 100 };
    });
}

export function resumirKardex(filas: FilaKardex[]) {
  const entradas = filas.reduce((s, f) => s + (f.tipo === "Ingreso" ? f.monto : 0), 0);
  const salidas = filas.reduce((s, f) => s + (f.tipo === "Egreso" ? f.monto : 0), 0);
  return { entradas, salidas, saldo: filas.at(-1)?.saldo ?? 0 };
}

export function csvKardex(filas: FilaKardex[]): string {
  const celda = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;
  const filasCsv = [
    ["Fecha", "Lote", "Tipo", "Concepto", "Entrada USD", "Salida USD", "Saldo USD"],
    ...filas.map((f) => [f.fecha, f.id_lote ?? "Granja", f.categoria, f.concepto,
      f.tipo === "Ingreso" ? f.monto.toFixed(2) : "", f.tipo === "Egreso" ? f.monto.toFixed(2) : "", f.saldo.toFixed(2)]),
  ];
  return `\uFEFF${filasCsv.map((fila) => fila.map(celda).join(";")).join("\r\n")}`;
}

export function calcularResumenNegocio(capital: number, utilidadesCerradas: number, retiros: number) {
  return Math.round((capital + utilidadesCerradas - retiros + Number.EPSILON) * 100) / 100;
}
