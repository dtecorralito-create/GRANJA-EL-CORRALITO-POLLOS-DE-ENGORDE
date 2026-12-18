export type EstadoDkpi = "verde" | "amarillo" | "rojo" | "info";
export type UmbralesDkpi = Record<string, number>;
export type VentaDkpi = { fecha: string; aves: number; pesoClienteLb: number; pesoVivoLb: number | null; real: boolean; ingreso: number; precioLb: number };
export type DatoScore = { clave: string; nombre: string; puntos: number; peso: number; aporte: number; mejora: string };

const DIV = (a: number, b: number) => b === 0 ? 0 : a / b;
export const GRAMOS_POR_LIBRA_DKPI = 453.59237;
export function estadoDkpi(valor: number | null, verde: number, rojo: number): EstadoDkpi {
  if (valor === null || !Number.isFinite(valor)) return "info";
  return verde >= rojo ? valor >= verde ? "verde" : valor >= rojo ? "amarillo" : "rojo" : valor <= verde ? "verde" : valor <= rojo ? "amarillo" : "rojo";
}
export function puntosDkpi(valor: number, verde: number, rojo: number): number {
  const malo = rojo + (rojo - verde);
  if (verde === malo) return 0;
  return Math.min(100, Math.max(0, (valor - malo) / (verde - malo) * 100));
}
export function calcularDkpis(input: {
  avesIniciales: number; bajas: number; cerrado: boolean; avesVivas: number; ventas: VentaDkpi[];
  pesoInicial: number; pesos: { fecha: string; edad: number; peso: number; esperado: number | null }[];
  alimentoLb: number; costoPollitos: number; costoAlimento: number; costoSanidad: number;
  gastos: { categoria: string; monto: number }[]; avesPorPesajeLb: number[]; dias: number; edad: number;
  areaM2: number; bajasSerie?: { fecha: string; aves: number }[]; parametros: UmbralesDkpi;
}) {
  const p = input.parametros;
  const ventas = input.ventas;
  const avesVendidas = ventas.reduce((s, v) => s + v.aves, 0);
  const lbCliente = ventas.reduce((s, v) => s + v.pesoClienteLb, 0);
  // Pollo vivo: el peso pesado ya es peso en pie. Procesado: peso vivo del preventa (si falta, el del cliente).
  const lbVivoVend = ventas.reduce((s, v) => s + (v.pesoVivoLb ?? v.pesoClienteLb), 0);
  const ingreso = ventas.reduce((s, v) => s + v.ingreso, 0);
  const pesoActual = input.pesos.at(-1)?.peso ?? input.pesoInicial;
  const pesoFinal = avesVendidas > 0 && lbVivoVend > 0 ? lbVivoVend / avesVendidas : pesoActual;
  const lbEnPie = input.avesVivas * pesoActual;
  const lbProducidas = lbVivoVend + lbEnPie;
  const viabilidad = DIV(input.cerrado ? avesVendidas : input.avesIniciales - input.bajas, input.avesIniciales) * 100;
  const mortalidadPct = DIV(input.bajas, input.avesIniciales) * 100;
  const ica = DIV(input.alimentoLb, lbProducidas);
  const gdp = DIV(pesoFinal - input.pesoInicial, input.dias);
  const individuales = input.avesPorPesajeLb.filter((n) => n > 0);
  const promedioInd = individuales.length ? individuales.reduce((a, b) => a + b, 0) / individuales.length : 0;
  const uniformes = promedioInd ? individuales.filter((n) => Math.abs(n - promedioInd) / promedioInd <= 0.1000000001).length : 0;
  const cv = individuales.length >= 2 && promedioInd ? Math.sqrt(individuales.reduce((s, n) => s + (n - promedioInd) ** 2, 0) / (individuales.length - 1)) / promedioInd * 100 : null;
  const ventasMerma = ventas.filter((v) => v.real && v.pesoVivoLb !== null && v.pesoVivoLb > 0);
  const lbVivoMerma = ventasMerma.reduce((s, v) => s + (v.pesoVivoLb ?? 0), 0);
  const lbClienteMerma = ventasMerma.reduce((s, v) => s + v.pesoClienteLb, 0);
  const mermaLb = ventasMerma.length ? lbVivoMerma - lbClienteMerma : null;
  const mermaPct = mermaLb === null ? null : DIV(mermaLb, lbVivoMerma) * 100;
  const categorias = new Map<string, number>([["Pollitos", input.costoPollitos], ["Alimento", input.costoAlimento], ["Sanidad", input.costoSanidad]]);
  input.gastos.forEach(({ categoria, monto }) => categorias.set(categoria || "Otros", (categorias.get(categoria || "Otros") ?? 0) + monto));
  const costoTotal = [...categorias.values()].reduce((a, b) => a + b, 0);
  const margen = ingreso - costoTotal;
  const costoLb = DIV(costoTotal, lbProducidas);
  const margenLb = DIV(margen, lbCliente);
  const rentabilidad = DIV(margen, costoTotal) * 100;
  const costoAve = DIV(costoTotal, avesVendidas + (input.cerrado ? 0 : input.avesVivas) || input.avesIniciales);
  const pctAlimento = DIV(input.costoAlimento, costoTotal) * 100;
  const costoAliLb = DIV(input.costoAlimento, lbProducidas);
  const precioMinObjetivo = costoLb * (1 + (p.MARGEN_OBJETIVO_PCT ?? 20) / 100);
  // Sin ventas, el punto de equilibrio usa el precio de referencia (PRECIO_LB_DEFAULT) y el peso actual por ave.
  const sinVentas = ventas.length === 0;
  const precioPorAve = sinVentas ? (p.PRECIO_LB_DEFAULT ?? 0) * DIV(lbEnPie, input.avesVivas) : DIV(ingreso, avesVendidas);
  const puntoEqAves = precioPorAve ? costoTotal / precioPorAve : 0;
  const puntoEqPrecio = costoLb;
  const roi = DIV(ingreso, costoTotal);
  const mermaEstado = estadoDkpi(mermaPct, p.MERMA_VERDE ?? 4, p.MERMA_ROJO ?? 6);
  const serieBio = input.pesos.map((x) => {
    const bajasHastaFecha = input.bajasSerie?.filter((b) => b.fecha <= x.fecha).reduce((s, b) => s + b.aves, 0) ?? input.bajas;
    const ventasHastaFecha = ventas.filter((v) => v.fecha <= x.fecha).reduce((s, v) => s + v.aves, 0);
    return { fecha: x.fecha, edad: x.edad, peso: x.peso, esperado: x.esperado, biomasa: x.peso * Math.max(0, input.avesIniciales - bajasHastaFecha - ventasHastaFecha) };
  });
  // Con el lote abierto y ventas parciales, el score valora las aves en pie al precio promedio vendido;
  // si no, la rentabilidad sale negativa solo porque falta vender.
  const precioLbVendido = DIV(ingreso, lbVivoVend);
  const ingresoScore = ingreso + (input.cerrado ? 0 : lbEnPie * precioLbVendido);
  const rentabilidadScore = DIV(ingresoScore - costoTotal, costoTotal) * 100;
  const margenLbScore = DIV(ingresoScore - costoTotal, lbCliente + (input.cerrado ? 0 : lbEnPie));
  const scoreItems = [
    ["RENT", "Rentabilidad", rentabilidadScore, p.RENT_VERDE ?? 25, p.RENT_ROJO ?? 15, ventas.length > 0, "Mejora el precio de venta o reduce costos."],
    ["ICA", "ICA", ica, p.ICA_VERDE ?? 2.3, p.ICA_ROJO ?? 2.5, ica > 0, "Revisa desperdicio, calidad de alimento y conversión."],
    ["VIAB", "Viabilidad", viabilidad, p.VIAB_VERDE ?? 96, p.VIAB_ROJO ?? 94, true, "Refuerza bioseguridad, ventilación y atención temprana."],
    ["COSTO_LB", "Costo por libra", costoLb, p.COSTOLB_VERDE ?? 0.66, p.COSTOLB_ROJO ?? 0.75, costoLb > 0, "Compara costo de alimento y gastos por libra."],
    ["MARGEN_LB", "Margen por libra", margenLbScore, p.MARGENLB_VERDE ?? 0.3, p.MARGENLB_ROJO ?? 0.2, ventas.length > 0, "Negocia precio y evita pérdidas de peso."],
    ["PESO", "Peso promedio", pesoFinal, p.PESO_OBJETIVO_LB ?? 6, (p.PESO_OBJETIVO_LB ?? 6) * 0.85, pesoFinal > 0, "Ajusta alimentación y manejo para llegar al peso objetivo."],
    ["PCT_ALI", "% Alimento", pctAlimento, p.PCTALI_VERDE ?? 72, p.PCTALI_ROJO ?? 78, pctAlimento > 0, "Reduce desperdicio y revisa el costo de compra."],
  ] as const;
  const scoreDetalle: DatoScore[] = scoreItems.map(([clave, nombre, valor, verde, rojo, valido, mejora]) => {
    const peso = ({ RENT: 25, ICA: 20, VIAB: 15, COSTO_LB: 15, MARGEN_LB: 10, PESO: 10, PCT_ALI: 5 } as Record<string, number>)[clave];
    const puntos = valido ? puntosDkpi(valor, verde, rojo) : 0;
    return { clave, nombre, puntos: Math.round(puntos), peso, aporte: Math.round(puntos * peso / 100 * 10) / 10, mejora };
  });
  const score = Math.round(scoreDetalle.reduce((s, x) => s + x.aporte, 0) * 10) / 10;
  const nivel = score >= 85 ? "Excelente" : score >= 70 ? "Bueno" : score >= 55 ? "Regular" : score >= 40 ? "Deficiente" : "Malo";
  const estadoBiomasa = serieBio.length < 2 ? "info" : serieBio.at(-1)!.biomasa >= serieBio.at(-2)!.biomasa ? "verde" : "rojo";
  const kpis = [
    { nombre: "Viabilidad", valor: viabilidad, unidad: "%", estado: estadoDkpi(viabilidad, p.VIAB_VERDE ?? 96, p.VIAB_ROJO ?? 94) },
    { nombre: "Conversión (ICA)", valor: ica, unidad: "", estado: estadoDkpi(ica, p.ICA_VERDE ?? 2.3, p.ICA_ROJO ?? 2.5) },
    { nombre: "Alimento por libra producida", valor: costoAliLb, unidad: "$ / lb", estado: "info" as EstadoDkpi },
    { nombre: "Libras de pollo en pie", valor: input.cerrado ? lbVivoVend : lbEnPie, unidad: "lb", estado: estadoBiomasa },
    { nombre: "Merma de peso", valor: mermaPct, extra: mermaLb, unidad: "%", estado: mermaEstado },
    { nombre: "Mortalidad", valor: mortalidadPct, unidad: "%", estado: estadoDkpi(mortalidadPct, p.MORT_VERDE ?? 4, p.MORT_ROJO ?? 6) },
    { nombre: "Engorde por día", valor: gdp, gramos: gdp * GRAMOS_POR_LIBRA_DKPI, unidad: "lb / día", estado: gdp < 0 ? "rojo" as EstadoDkpi : estadoDkpi(gdp, p.GDP_VERDE ?? 0.132, p.GDP_ROJO ?? 0.121) },
    { nombre: "Uniformidad", valor: individuales.length ? DIV(uniformes, individuales.length) * 100 : null, extra: cv, unidad: "%", estado: individuales.length ? estadoDkpi(DIV(uniformes, individuales.length) * 100, 80, 70) : "info" as EstadoDkpi },
  ];
  const avesBase = avesVendidas + (input.cerrado ? 0 : input.avesVivas) || input.avesIniciales;
  const finanzas = { costoLb, rentabilidad, pctAlimento, puntoEqAves, puntoEqPrecio, roi, margenLb, costoAve, costoAlimentoAve: DIV(input.costoAlimento, avesBase), costoAliLb, costoAlimento: input.costoAlimento, precioMinObjetivo, sinVentas, precioReferencia: p.PRECIO_LB_DEFAULT ?? 0, margen, costoTotal, ingreso, categorias: [...categorias].map(([categoria, monto]) => ({ categoria, monto, pct: DIV(monto, costoTotal) * 100 })) };
  return { kpis, finanzas, score: { total: score, nivel, detalle: scoreDetalle }, graficas: { serieBio, pesos: input.pesos, mortalidad: [] as { fecha: string; aves: number }[] }, resumen: { avesVendidas, lbCliente, lbProducidas, lbEnPie, costoTotal, mermaLb, mermaPct, cv } };
}

