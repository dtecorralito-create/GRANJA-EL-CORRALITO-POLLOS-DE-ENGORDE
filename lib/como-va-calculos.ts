export type EstadoIndicador = "verde" | "amarillo" | "rojo" | "info";
export type IndicadorProductivo = { nombre: string; valor: number | null; unidad: string; estado: EstadoIndicador; descripcion: string; recomendacion?: string };
export function estadoMenor(valor: number, verde: number, rojo: number): EstadoIndicador { return valor <= verde ? "verde" : valor <= rojo ? "amarillo" : "rojo"; }
export function calcularComoVa(input: {
  avesIniciales: number; avesVivas: number; mortalidad: number; edad: number; pesoInicial: number; pesoActual: number | null; pesoEsperado: number | null;
  edadPeso: number; pesoPrevio: number | null; diasEntrePesos: number; alimentoLb: number; biomasaLb: number;
  consumoRecienteLb: number | null; avesConsumo: number; consumoEsperadoLb: number | null; gdpEsperado: number | null; pesoObjetivoLb: number;
  parametros: Record<string, number>;
}): { estado: EstadoIndicador; diagnostico: string; recomendaciones: string[]; indicadores: IndicadorProductivo[] } {
  const p = input.parametros;
  const mortPct = input.avesIniciales ? input.mortalidad / input.avesIniciales * 100 : 0;
  const peso = input.pesoActual ?? input.pesoInicial;
  const pesoPct = input.pesoEsperado && input.pesoActual != null ? peso / input.pesoEsperado * 100 : null;
  const gdp = input.pesoActual != null && input.diasEntrePesos > 0 ? (peso - (input.pesoPrevio ?? input.pesoInicial)) / input.diasEntrePesos : null;
  const gdpPct = gdp != null && input.gdpEsperado ? gdp / input.gdpEsperado * 100 : null;
  const vivasBiomasa = input.biomasaLb;
  const ica = input.biomasaLb > 0 ? input.alimentoLb / input.biomasaLb : null;
  const consumoPct = input.consumoRecienteLb != null && input.avesConsumo > 0 && input.consumoEsperadoLb ? (input.consumoRecienteLb / input.avesConsumo) / input.consumoEsperadoLb * 100 : null;
  const diasObjetivo = peso >= input.pesoObjetivoLb ? 0 : gdp && gdp > 0 ? Math.ceil((input.pesoObjetivoLb - peso) / gdp) : null;
  const pesoVerde = p.PESO_DESV_VERDE ?? 5; const pesoRojo = p.PESO_DESV_ROJO ?? 10;
  const indicadores: IndicadorProductivo[] = [
    { nombre: "Mortalidad", valor: mortPct, unidad: "%", estado: estadoMenor(mortPct, p.MORT_VERDE ?? 4, p.MORT_ROJO ?? 6), descripcion: `${input.mortalidad} bajas de ${input.avesIniciales} aves.`, recomendacion: "Revisa ventilación, temperatura y sanidad." },
    { nombre: "Peso frente a la curva", valor: pesoPct, unidad: "%", estado: pesoPct == null ? "info" : pesoPct >= 100 - pesoVerde ? "verde" : pesoPct >= 100 - pesoRojo ? "amarillo" : "rojo", descripcion: "Último control comparado con la referencia para su edad.", recomendacion: "Revisa alimento, agua y manejo del lote." },
    { nombre: "Conversión acumulada (ICA)", valor: ica, unidad: "lb/lb", estado: ica == null || ica <= 0 ? "info" : estadoMenor(ica, p.ICA_VERDE ?? 2.3, p.ICA_ROJO ?? 2.5), descripcion: "Alimento entregado dividido entre biomasa actual.", recomendacion: "Revisa desperdicio y consumo de alimento." },
    { nombre: "Engorde diario (GDP)", valor: gdp, unidad: "lb/día", estado: gdp == null ? "info" : gdp < 0 ? "rojo" : gdpPct == null ? "info" : gdpPct >= 100 - (p.CONSUMO_DESV_VERDE ?? 10) ? "verde" : gdpPct >= 100 - (p.CONSUMO_DESV_ROJO ?? 20) ? "amarillo" : "rojo", descripcion: "Ganancia promedio diaria desde el control anterior.", recomendacion: "Registra el peso semanal para vigilar el crecimiento." },
    { nombre: "Consumo frente a referencia", valor: consumoPct, unidad: "%", estado: consumoPct == null ? "info" : Math.abs(consumoPct - 100) <= (p.CONSUMO_DESV_VERDE ?? 10) ? "verde" : Math.abs(consumoPct - 100) <= (p.CONSUMO_DESV_ROJO ?? 20) ? "amarillo" : "rojo", descripcion: "Último consumo diario por ave comparado con la curva.", recomendacion: "Revisa salud, desperdicio y disponibilidad de alimento." },
    { nombre: "Días para el peso objetivo", valor: diasObjetivo, unidad: "días", estado: diasObjetivo === 0 ? "verde" : diasObjetivo == null ? "info" : "info", descripcion: diasObjetivo === 0 ? "Ya alcanzó el peso de venta." : "Estimación según el engorde diario reciente." },
    { nombre: "Biomasa viva", valor: vivasBiomasa, unidad: "lb", estado: "info", descripcion: "Aves vivas multiplicadas por el último peso promedio." },
  ];
  const estados = indicadores.slice(0, 5).map((i) => i.estado);
  const estado = estados.includes("rojo") ? "rojo" : estados.includes("amarillo") ? "amarillo" : estados.some((e) => e === "verde") ? "verde" : "info";
  const diagnostico = estado === "verde" ? "Vamos BIEN" : estado === "amarillo" ? "ATENCIÓN" : estado === "rojo" ? "Vamos MAL" : "Sin datos suficientes";
  const recomendaciones = [...new Set(indicadores.filter((i) => i.estado === "rojo" && i.recomendacion).map((i) => i.recomendacion!))].slice(0, 3);
  void input.edad; void input.edadPeso;
  return { estado, diagnostico, recomendaciones, indicadores };
}

