// Utilidades puras para la pantalla de Auditoría (solo superadministrador).

export type FilaAuditoria = {
  id: number;
  fecha: string;
  correo: string | null;
  nombre: string | null;
  accion: string;
  tabla: string;
  id_registro: string | null;
  antes: Record<string, unknown> | null;
  despues: Record<string, unknown> | null;
};

export type Cambio = { campo: string; antes: string; despues: string };

const OCULTOS = new Set(["created_at", "created_by", "id_operacion", "autorizacion_id_operacion"]);

function texto(valor: unknown): string {
  if (valor === null || valor === undefined || valor === "") return "—";
  if (typeof valor === "object") return JSON.stringify(valor);
  return String(valor);
}

// Campos que cambiaron. En una creación o un borrado, todos los campos con valor.
export function cambiosDeFila(fila: Pick<FilaAuditoria, "antes" | "despues">): Cambio[] {
  const antes = fila.antes ?? {};
  const despues = fila.despues ?? {};
  const campos = [...new Set([...Object.keys(antes), ...Object.keys(despues)])].filter((c) => !OCULTOS.has(c));
  return campos
    .filter((c) => JSON.stringify(antes[c] ?? null) !== JSON.stringify(despues[c] ?? null))
    .map((c) => ({ campo: c, antes: fila.antes ? texto(antes[c]) : "—", despues: fila.despues ? texto(despues[c]) : "—" }));
}

const NOMBRES_TABLA: Record<string, string> = {
  lotes: "Lotes", registro_diario: "Registro diario", bajas: "Bajas", control_peso: "Peso semanal",
  pesaje_individual: "Pesaje preventa", ventas: "Ventas", pagos_venta: "Cobros", compras_alimento: "Compras de alimento",
  entregas_alimento: "Entregas de alimento", gastos_lote: "Gastos", gastos_compartidos: "Gastos compartidos",
  sanidad: "Sanidad", ingresos_lote: "Ingresos", capital_movimientos: "Capital", cierres_lote: "Cierres",
  parametros: "Parámetros", tabla_referencia: "Curva de referencia", perfiles: "Usuarios", apariencia: "Apariencia", cuadres_lote: "Cuadres",
};

export function nombreTabla(tabla: string): string {
  return NOMBRES_TABLA[tabla] ?? tabla;
}

export const TABLAS_AUDITADAS = Object.keys(NOMBRES_TABLA);

// CSV para Excel en español: separador ";" y BOM UTF-8.
export function csvAuditoria(filas: FilaAuditoria[]): string {
  const celda = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lineas = [["Fecha", "Usuario", "Correo", "Acción", "Módulo", "Registro", "Cambios"].map(celda).join(";")];
  for (const f of filas) {
    const cambios = cambiosDeFila(f).map((c) => `${c.campo}: ${c.antes} → ${c.despues}`).join(" | ");
    lineas.push([f.fecha, f.nombre ?? "", f.correo ?? "", f.accion, nombreTabla(f.tabla), f.id_registro ?? "", cambios].map(celda).join(";"));
  }
  return "﻿" + lineas.join("\r\n");
}
