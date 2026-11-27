export type ValorParametro = { nombre: string; valor: number | null };

export const VALORES_PREDETERMINADOS: Record<string, number> = {
  RENDIMIENTO_PCT: 100, PRECIO_LB_DEFAULT: 0, EDAD_INGRESO_DIAS: 1, OUTLIER_DESV_PCT: 30,
  CAPITAL_MINIMO: 100, RUNWAY_MESES_MIN: 3, PESO_OBJETIVO_LB: 6, GANANCIA_MIN_PCT: 20, GANANCIA_MAX_PCT: 30,
  MARGEN_OBJETIVO_PCT: 20,
  MORT_SEM1_VERDE: 1, MORT_SEM1_ROJO: 1.5, TEMP_AMPLITUD_VERDE: 5, TEMP_AMPLITUD_ROJO: 7,
  ALIMENTO_DIAS_MIN: 3, STOCK_MIN_LB: 300, DESPERDICIO_ALERTA_PCT: 2, VIAB_VERDE: 96, VIAB_ROJO: 94,
  MORT_VERDE: 4, MORT_ROJO: 6, ICA_VERDE: 2.3, ICA_ROJO: 2.5, GDP_VERDE: 0.132, GDP_ROJO: 0.121,
  IEP_VERDE: 340, IEP_ROJO: 300, CV_VERDE: 10, CV_ROJO: 12, DENS_MIN: 8, DENS_MAX: 10,
  COSTOLB_VERDE: 0.66, COSTOLB_ROJO: 0.75, MARGENLB_VERDE: 0.3, MARGENLB_ROJO: 0.2,
  RENT_VERDE: 25, RENT_ROJO: 15, COSTOAVE_VERDE: 2.7, COSTOAVE_ROJO: 3, PCTALI_VERDE: 72,
  PCTALI_ROJO: 78, PE_VERDE: 60, PE_ROJO: 90, ROI_VERDE: 1.2, ROI_ROJO: 1, MERMA_VERDE: 4,
  MERMA_ROJO: 6, PESO_DESV_VERDE: 5, PESO_DESV_ROJO: 10, CONSUMO_DESV_VERDE: 10, CONSUMO_DESV_ROJO: 20,
};

const PARES_MENOR = ["MORT_SEM1", "TEMP_AMPLITUD", "ICA", "CV", "DENS", "COSTOLB", "COSTOAVE", "PCTALI", "PE", "MERMA", "PESO_DESV", "CONSUMO_DESV"];
const PARES_MAYOR = ["VIAB", "GDP", "IEP", "MARGENLB", "RENT", "ROI"];

export function validarParametros(parametros: ValorParametro[]): string[] {
  const porNombre = new Map(parametros.map((p) => [p.nombre, p.valor]));
  const errores: string[] = [];
  for (const [nombre, valor] of porNombre) {
    if (valor === null || !Number.isFinite(valor)) errores.push(`${nombre}: ingresa un número válido.`);
    else if (valor < 0) errores.push(`${nombre}: el valor no puede ser negativo.`);
  }
  for (const base of PARES_MENOR) {
    const verde = porNombre.get(`${base}_VERDE`);
    const rojo = porNombre.get(`${base}_ROJO`);
    if (verde != null && rojo != null && verde >= rojo) errores.push(`${base}: el valor verde debe ser menor que el rojo.`);
  }
  for (const base of PARES_MAYOR) {
    const verde = porNombre.get(`${base}_VERDE`);
    const rojo = porNombre.get(`${base}_ROJO`);
    if (verde != null && rojo != null && verde <= rojo) errores.push(`${base}: el valor verde debe ser mayor que el rojo.`);
  }
  const gananciaMin = porNombre.get("GANANCIA_MIN_PCT");
  const gananciaMax = porNombre.get("GANANCIA_MAX_PCT");
  if (gananciaMin != null && gananciaMax != null && gananciaMin > gananciaMax) errores.push("GANANCIA_MIN_PCT debe ser menor o igual que GANANCIA_MAX_PCT.");
  const densMin = porNombre.get("DENS_MIN");
  const densMax = porNombre.get("DENS_MAX");
  if (densMin != null && densMax != null && densMin >= densMax) errores.push("DENS_MIN debe ser menor que DENS_MAX.");
  return errores;
}
