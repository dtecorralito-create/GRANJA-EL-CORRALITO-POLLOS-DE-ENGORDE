export type FotoCierre = {
  id: string;
  id_lote: string;
  fecha_cierre: string;
  resumen: Record<string, number | string | boolean | null>;
  aves_ajustadas: number;
  created_at: string;
};
