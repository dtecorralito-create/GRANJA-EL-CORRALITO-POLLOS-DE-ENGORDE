export type ConversionSemana = { semana: number; edad: number; desde: string; hasta: string; alimentoLb: number; alimentoAcumuladoLb: number; pesoLb: number | null; biomasaLb: number | null; gananciaLb: number | null; avesVivas: number; real: number | null; acumulada: number | null; esperada: number | null; desviacionPct: number | null; estado: "verde" | "amarillo" | "rojo" | "info" };
export type IndicadorComoVa = { nombre: string; valor: number | null; unidad: string; estado: "verde" | "amarillo" | "rojo" | "info"; descripcion: string; recomendacion?: string };

