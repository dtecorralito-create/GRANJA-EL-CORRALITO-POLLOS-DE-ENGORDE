export type FilaReporte = Record<string, string | number | boolean | null | undefined>;
export type Reporte = { titulo: string; descripcion: string; columnas: string[]; filas: FilaReporte[]; dinero: boolean };

