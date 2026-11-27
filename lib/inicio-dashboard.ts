import { calcularKpis } from "@/lib/kpis";

export type FilaImporte = { id_lote: string; monto: number };

export function resumirImportes(ids: string[], ingresos: FilaImporte[], gastos: FilaImporte[]) {
  return ids.map((id_lote) => ({
    id_lote,
    ingresos: ingresos.filter((fila) => fila.id_lote === id_lote).reduce((suma, fila) => suma + Number(fila.monto || 0), 0),
    gastos: gastos.filter((fila) => fila.id_lote === id_lote).reduce((suma, fila) => suma + Number(fila.monto || 0), 0),
  }));
}

export function porcentajeMortalidad(bajas: number, iniciales: number) {
  return iniciales > 0 ? (bajas / iniciales) * 100 : 0;
}

export function calcularIndicadoresGenerales(lotes: {
  avesIniciales: number;
  bajas: number;
  vendidas: number;
  avesVivas: number;
  pesoInicial: number;
  pesoActual: number;
  pesoEsperado: number;
  edad: number;
  alimentoLb: number;
  lbVendidas: number;
}[], parametros: Record<string, number>) {
  const iniciales = lotes.reduce((suma, lote) => suma + lote.avesIniciales, 0);
  const bajas = lotes.reduce((suma, lote) => suma + lote.bajas, 0);
  const avesVivas = lotes.reduce((suma, lote) => suma + lote.avesVivas, 0);
  const pesos = lotes.filter((lote) => lote.pesoActual > 0);
  const pesoBiomasa = pesos.reduce((suma, lote) => suma + lote.pesoActual * lote.avesVivas, 0);
  const avesConPeso = pesos.reduce((suma, lote) => suma + lote.avesVivas, 0);
  const pesoPromedio = avesConPeso > 0 ? pesoBiomasa / avesConPeso : 0;
  const pesoEsperadoTotal = pesos.reduce((suma, lote) => suma + lote.pesoEsperado * lote.avesVivas, 0);
  const esperado = avesConPeso > 0 ? pesoEsperadoTotal / avesConPeso : 0;
  const calculados = lotes.map((lote) => calcularKpis({
    avesIniciales: lote.avesIniciales,
    mortalidad: lote.bajas,
    avesVendidas: lote.vendidas,
    cerrado: false,
    pesoInicial: lote.pesoInicial,
    pesoActual: lote.pesoActual,
    pesoEsperado: lote.pesoEsperado,
    dias: Math.max(lote.edad, 1),
    alimentoLb: lote.alimentoLb,
    lbVendidas: lote.lbVendidas,
    avesVivas: lote.avesVivas,
    pesos: [],
    parametros,
  }));
  const librasProducidas = calculados.reduce((suma, lote) => suma + lote.lbProducidas, 0);
  const alimento = lotes.reduce((suma, lote) => suma + lote.alimentoLb, 0);
  return {
    avesVivas,
    bajas,
    iniciales,
    mortalidad: porcentajeMortalidad(bajas, iniciales),
    ica: librasProducidas > 0 ? alimento / librasProducidas : 0,
    pesoPromedio,
    pesoEsperado: esperado,
    desviacionPeso: esperado > 0 ? ((pesoPromedio - esperado) / esperado) * 100 : null,
  };
}
