// Inversión del lote y costo promedio por libra (hasta hoy y proyectado al cierre).

export type DatosCostoLibra = {
  costoPollitos: number;
  costoAlimento: number; // alimento entregado × su costo
  costoGastos: number;
  costoSanidad: number;
  avesVivas: number;
  pesoActualLb: number | null; // último peso promedio por ave
  pesoSacrificioLb: number | null; // peso de referencia del día objetivo, por ave
  alimentoFaltanteLbPorAve: number; // consumo de referencia desde hoy hasta el día objetivo, por ave
  costoAlimentoLb: number | null; // costo promedio ponderado del alimento
  librasVendidasLb?: number; // libras en pie de las ventas autorizadas (ya producidas, siguen contando)
  avesVendidas?: number; // aves de ventas autorizadas: la proyección las cuenta como si siguieran en el lote
};

export type CostoLibra = {
  invertido: number;
  librasHoy: number | null;
  costoLbHoy: number | null;
  alimentoFaltanteLb: number;
  costoAlimentoFaltante: number | null;
  invertidoCierre: number | null;
  librasCierre: number | null;
  costoLbCierre: number | null;
};

const redondear = (valor: number, decimales = 2) => Math.round(valor * 10 ** decimales) / 10 ** decimales;

export function calcularCostoLibra(d: DatosCostoLibra): CostoLibra {
  const invertido = redondear(d.costoPollitos + d.costoAlimento + d.costoGastos + d.costoSanidad);
  // Las aves vendidas ya se produjeron: su costo sigue en lo invertido, así que sus libras también cuentan.
  const vendidas = Math.max(0, d.librasVendidasLb ?? 0);
  const librasHoy = d.pesoActualLb && (d.avesVivas > 0 || vendidas > 0) ? d.pesoActualLb * Math.max(0, d.avesVivas) + vendidas : null;
  // La proyección es una estimación: se calcula con todas las aves (vivas + vendidas) para que las ventas no la muevan.
  const avesProyeccion = Math.max(0, d.avesVivas) + Math.max(0, d.avesVendidas ?? 0);
  const librasCierre = d.pesoSacrificioLb && avesProyeccion > 0 ? d.pesoSacrificioLb * avesProyeccion : null;
  const alimentoFaltanteLb = Math.max(0, d.alimentoFaltanteLbPorAve) * avesProyeccion;
  const costoAlimentoFaltante = d.costoAlimentoLb != null ? alimentoFaltanteLb * d.costoAlimentoLb : null;
  const invertidoCierre = costoAlimentoFaltante != null ? invertido + costoAlimentoFaltante : null;
  return {
    invertido,
    librasHoy: librasHoy == null ? null : redondear(librasHoy),
    costoLbHoy: librasHoy ? redondear(invertido / librasHoy) : null,
    alimentoFaltanteLb: redondear(alimentoFaltanteLb),
    costoAlimentoFaltante: costoAlimentoFaltante == null ? null : redondear(costoAlimentoFaltante),
    invertidoCierre: invertidoCierre == null ? null : redondear(invertidoCierre),
    librasCierre: librasCierre == null ? null : redondear(librasCierre),
    costoLbCierre: librasCierre && invertidoCierre != null ? redondear(invertidoCierre / librasCierre) : null,
  };
}

// Libras en pie de las ventas autorizadas: peso vivo del preventa si lo hay; si no, el peso pesado (pollo vivo).
export function librasVivasVendidas(ventas: { estado_venta?: string | null; peso_pesado_lb?: number | string | null; peso_vivo_ref_lb?: number | string | null }[]): number {
  return ventas
    .filter((v) => (v.estado_venta ?? "Autorizada") === "Autorizada")
    .reduce((s, v) => s + (Number(v.peso_vivo_ref_lb ?? 0) > 0 ? Number(v.peso_vivo_ref_lb) : Number(v.peso_pesado_lb ?? 0)), 0);
}

// Consumo de referencia por ave desde la edad actual (exclusiva) hasta el día objetivo (inclusive).
export function alimentoFaltantePorAve(curva: { edad_dias: number; consumo_dia_lb?: number | null }[], edadActual: number, diaObjetivo: number): number {
  return curva
    .filter((fila) => fila.edad_dias > edadActual && fila.edad_dias <= diaObjetivo)
    .reduce((suma, fila) => suma + Number(fila.consumo_dia_lb ?? 0), 0);
}

// Costo promedio ponderado por libra de las entregas de alimento que tienen costo.
export function costoPromedioAlimento(entregas: { cantidad_lb: number; costo_lb: number | null }[]): number | null {
  const conCosto = entregas.filter((e) => e.costo_lb != null && Number(e.costo_lb) > 0);
  const libras = conCosto.reduce((s, e) => s + Number(e.cantidad_lb), 0);
  if (!libras) return null;
  return conCosto.reduce((s, e) => s + Number(e.cantidad_lb) * Number(e.costo_lb), 0) / libras;
}
