export type RegistroExportable = {
  tipo: string;
  id: string;
  lote: string;
  fecha: string;
  autor: string;
  resumen: string;
  datos: Record<string, string | number | null>;
};

export type SubtotalCategoria = {
  tipo: string;
  registros: number;
  aves: number;
  lb: number;
  usd: number;
  promedioLb: number | null;
};

export function agruparYSubtotalizar(registros: RegistroExportable[], mostrarDinero: boolean): SubtotalCategoria[] {
  const categorias = new Map<string, RegistroExportable[]>();
  for (const registro of registros) categorias.set(registro.tipo, [...(categorias.get(registro.tipo) ?? []), registro]);
  return [...categorias].map(([tipo, filas]) => ({
    tipo,
    registros: filas.length,
    aves: sumar(filas, "aves"),
    lb: sumar(filas, "lb"),
    usd: mostrarDinero ? sumar(filas, "usd") : 0,
    promedioLb: tipo === "Peso" ? promedio(filas, "peso_prom_lb") : null,
  }));
}

export function crearCsvRegistros(registros: RegistroExportable[], mostrarDinero: boolean): string {
  const claves = [...new Set(registros.flatMap((r) => Object.keys(r.datos)))].filter((k) => mostrarDinero || !/(usd|costo|precio|monto|ingreso)/i.test(k));
  const cabeceras = ["Lote", "Tipo", "Fecha", "Autor", ...claves];
  const filas = registros.map((r) => [r.lote, r.tipo, r.fecha, r.autor, ...claves.map((k) => r.datos[k] ?? "")]);
  return "\uFEFF" + [cabeceras, ...filas].map((fila) => fila.map(celdaCsv).join(";")).join("\r\n");
}

function sumar(filas: RegistroExportable[], clave: string) {
  return filas.reduce((total, fila) => total + Number(fila.datos[clave] ?? 0), 0);
}

function promedio(filas: RegistroExportable[], clave: string) {
  const valores = filas.map((fila) => Number(fila.datos[clave])).filter(Number.isFinite);
  return valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : null;
}

function celdaCsv(valor: string | number) {
  const texto = String(valor).replaceAll('"', '""');
  return /[;\r\n"]/.test(texto) ? `"${texto}"` : texto;
}
