export type FilaConGeneticaYEdad = { genetica: string; edad_dias: number };

function normalizarGenetica(genetica: string): string {
  return genetica.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** Selecciona la curva propia del lote o la curva ESTANDAR, ordenada por edad. */
export function curvaDeGenetica<T extends FilaConGeneticaYEdad>(filas: T[], genetica: string): T[] {
  const buscada = normalizarGenetica(genetica);
  const propias = filas.filter((fila) => normalizarGenetica(fila.genetica) === buscada);
  const seleccion = propias.length
    ? propias
    : filas.filter((fila) => normalizarGenetica(fila.genetica) === "ESTANDAR");
  return [...seleccion].sort((a, b) => a.edad_dias - b.edad_dias);
}
