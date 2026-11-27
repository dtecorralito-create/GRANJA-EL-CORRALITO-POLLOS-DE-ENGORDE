export type FilaReferenciaHerramientas = {
  genetica: string;
  edad_dias: number;
  consumo_dia_lb: number | null;
};

export type AvisoHerramientas = {
  id: string;
  prioridad: "alta" | "media" | "info";
  titulo: string;
  detalle: string;
  href: string;
  lote?: string;
};
