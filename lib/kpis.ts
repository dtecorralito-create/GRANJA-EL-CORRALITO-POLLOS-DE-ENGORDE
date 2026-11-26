export type EstadoKpi = "verde" | "amarillo" | "rojo" | "info";
export type UmbralesKpi = Record<string, number>;
export type Kpi = { numero: number; nombre: string; valor: number | null; unidad: string; estado: EstadoKpi; rango: string; explica: string; extra?: string };

export function safeDiv(n: number, d: number) { return d ? n / d : 0; }
export function estadoMenor(valor: number, verde: number, rojo: number): EstadoKpi { return valor <= verde ? "verde" : valor <= rojo ? "amarillo" : "rojo"; }
export function estadoMayor(valor: number, verde: number, rojo: number): EstadoKpi { return valor >= verde ? "verde" : valor >= rojo ? "amarillo" : "rojo"; }

export function calcularKpis(input: { avesIniciales: number; mortalidad: number; avesVendidas: number; cerrado: boolean; pesoInicial: number; pesoActual: number; pesoEsperado: number; dias: number; alimentoLb: number; lbVendidas: number; avesVivas: number; pesos: { fecha: string; peso: number }[]; parametros: UmbralesKpi }) {
  const p = input.parametros;
  const viabilidad = safeDiv(input.cerrado ? input.avesVendidas : input.avesIniciales - input.mortalidad, input.avesIniciales) * 100;
  const mortalidadPct = safeDiv(input.mortalidad, input.avesIniciales) * 100;
  const lbEnPie = input.avesVivas * input.pesoActual;
  const biomasa = input.cerrado ? input.lbVendidas : lbEnPie;
  const producidas = input.lbVendidas + lbEnPie;
  const ica = safeDiv(input.alimentoLb, producidas);
  const gdp = safeDiv(input.pesoActual - input.pesoInicial, input.dias);
  const desviacion = safeDiv(input.pesoActual - input.pesoEsperado, input.pesoEsperado) * 100;
  const tendencia = input.pesos.length > 1 ? input.pesos[input.pesos.length - 1].peso >= input.pesos[input.pesos.length - 2].peso ? "verde" : "rojo" : "info";
  const kpis: Kpi[] = [
    { numero: 1, nombre: "Viabilidad", valor: viabilidad, unidad: "%", estado: estadoMayor(viabilidad, p.VIAB_VERDE, p.VIAB_ROJO), rango: `≥ ${p.VIAB_VERDE}% verde · ${p.VIAB_ROJO}–${p.VIAB_VERDE}% amarillo · < ${p.VIAB_ROJO}% rojo`, explica: "Porcentaje de aves que llegaron a la venta. Mide el manejo sanitario." },
    { numero: 2, nombre: "Mortalidad", valor: mortalidadPct, unidad: "%", estado: estadoMenor(mortalidadPct, p.MORT_VERDE, p.MORT_ROJO), rango: `≤ ${p.MORT_VERDE}% verde · ${p.MORT_VERDE}–${p.MORT_ROJO}% amarillo · > ${p.MORT_ROJO}% rojo`, explica: `Aves muertas en el ciclo (${input.mortalidad}). Detecta enfermedad, calor o mala ventilación.` },
    { numero: 3, nombre: "Alimento por libra de pollo (conversión)", valor: ica, unidad: "lb/lb", estado: ica > 0 ? estadoMenor(ica, p.ICA_VERDE, p.ICA_ROJO) : "info", rango: `≤ ${p.ICA_VERDE} verde · ${p.ICA_VERDE}–${p.ICA_ROJO} amarillo · > ${p.ICA_ROJO} rojo`, explica: "Libras de alimento usadas para producir 1 lb de pollo.", extra: `${input.alimentoLb} lb entregadas / ${producidas} lb producidas` },
    { numero: 4, nombre: "Engorde por día", valor: gdp, unidad: "lb/día", estado: gdp < 0 ? "rojo" : gdp > 0 ? estadoMayor(gdp, p.GDP_VERDE, p.GDP_ROJO) : "info", rango: `≥ ${p.GDP_VERDE} verde · ${p.GDP_ROJO}–${p.GDP_VERDE} amarillo · < ${p.GDP_ROJO} rojo`, explica: "Libras que engorda cada pollo por día.", extra: gdp < 0 ? "El último peso es menor que el peso inicial: revise el control de peso" : "" },
    { numero: 5, nombre: "Libras de pollo en pie", valor: biomasa, unidad: "lb", estado: tendencia, rango: "Debe subir semana a semana", explica: "Peso vivo total de las aves." },
    { numero: 6, nombre: "Peso actual frente a la curva", valor: desviacion, unidad: "%", estado: Math.abs(desviacion) <= (p.PESO_DESV_VERDE ?? 5) ? "verde" : Math.abs(desviacion) <= (p.PESO_DESV_ROJO ?? 10) ? "amarillo" : "rojo", rango: `±${p.PESO_DESV_VERDE ?? 5}% verde · hasta ±${p.PESO_DESV_ROJO ?? 10}% amarillo · fuera rojo`, explica: "Diferencia porcentual entre el peso actual y el peso esperado de la curva." },
  ];
  if (!input.cerrado && input.avesVendidas === 0) { kpis[0].explica = "Viabilidad provisional: aves vivas estimadas frente a las iniciales; se confirma al vender o cerrar."; }
  return { kpis, biomasa, lbProducidas: producidas, pesoDesviacionPct: desviacion };
}
