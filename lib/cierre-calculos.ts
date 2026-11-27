export type ResumenCierre = {
  avesIniciales: number;
  mortalidad: number;
  avesVendidas: number;
  avesVivas: number;
  pesoPromedioLb: number;
  alimentoLb: number;
  ingresosVentas: number;
  ingresosExtra: number;
  gastos: number;
  costoAlimento: number;
  costoSanidad: number;
  costoPollitos: number;
};

export function calcularResumenCierre(datos: ResumenCierre) {
  const librasVendidas = datos.pesoPromedioLb * datos.avesVendidas;
  const librasEnPie = datos.pesoPromedioLb * datos.avesVivas;
  const librasProducidas = librasVendidas + librasEnPie;
  const costoTotal = datos.costoPollitos + datos.costoAlimento + datos.costoSanidad + datos.gastos;
  return {
    librasVendidas,
    librasEnPie,
    librasProducidas,
    mortalidadPct: datos.avesIniciales ? (datos.mortalidad / datos.avesIniciales) * 100 : 0,
    viabilidadPct: datos.avesIniciales ? ((datos.avesIniciales - datos.mortalidad) / datos.avesIniciales) * 100 : 0,
    ica: librasProducidas ? datos.alimentoLb / librasProducidas : 0,
    ingresos: datos.ingresosVentas + datos.ingresosExtra,
    costoTotal,
    utilidad: datos.ingresosVentas + datos.ingresosExtra - costoTotal,
    costoPorLb: librasProducidas ? costoTotal / librasProducidas : 0,
  };
}
