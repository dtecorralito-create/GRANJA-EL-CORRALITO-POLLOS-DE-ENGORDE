export type FilaTablaReferenciaDalim = {
  genetica: string;
  edad_dias: number;
  peso_lb: number | null;
  consumo_dia_lb: number | null;
  consumo_acum_lb: number | null;
};

export type ResumenAlimentacionDalim = {
  consumoHoyLbAve: number | null;
  pesoHoyLb: number | null;
  pesoSacrificioLb: number | null;
};
