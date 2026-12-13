// Lee una lista de pesos pegada (como la mandan: "1. 5.67", "2. 6.89"...) y analiza la uniformidad
// y qué tan confiable es el promedio para estimar las libras de la venta.

export const GRAMOS_LB = 453.59237;

export type UnidadLista = "auto" | "lb" | "g";

export type ListaLeida = { pesosLb: number[]; unidad: "lb" | "g"; ignoradas: string[] };

// Quita la numeración del inicio ("1.", "2)", "#3 -", "Ave 4:") y toma los números que quedan.
export function leerListaPesos(texto: string, unidad: UnidadLista = "auto"): ListaLeida {
  const crudos: number[] = [];
  const ignoradas: string[] = [];
  for (const original of texto.split(/\r?\n/)) {
    const linea = original.trim();
    if (!linea) continue;
    const sinIndice = linea.replace(/^(?:ave|pollo|n[°º.]?)?\s*#?\s*\d+\s*[.)\-:]\s+/i, "");
    // Títulos, nombres o fechas ("Muestra galpón 1", "13/12/2026") no son pesos.
    const sinUnidades = sinIndice.replace(/\b(?:lbs?|libras?|gr?|gramos?)\b/gi, "");
    if (/[a-záéíóúñ/]/i.test(sinUnidades)) { ignoradas.push(linea); continue; }
    const numeros = [...sinIndice.matchAll(/\d+(?:[.,]\d+)?/g)].map((m) => Number(m[0].replace(",", "."))).filter((n) => Number.isFinite(n) && n > 0);
    if (numeros.length) crudos.push(...numeros);
    else ignoradas.push(linea);
  }
  const ordenados = [...crudos].sort((a, b) => a - b);
  const mediana = ordenados.length ? ordenados[Math.floor(ordenados.length / 2)] : 0;
  const u: "lb" | "g" = unidad === "auto" ? (mediana > 60 ? "g" : "lb") : unidad;
  const pesosLb = crudos.map((n) => (u === "g" ? n / GRAMOS_LB : n)).map((n) => Math.round(n * 10000) / 10000);
  return { pesosLb, unidad: u, ignoradas };
}

// t de Student al 95 % (dos colas) para muestras pequeñas; desde 30 aves se usa 1.96.
const T95 = [0, 12.71, 4.3, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.2, 2.18, 2.16, 2.14, 2.13, 2.12, 2.11, 2.1, 2.09, 2.09, 2.08, 2.07, 2.07, 2.06, 2.06, 2.06, 2.05, 2.05, 2.05];
const t95 = (gl: number) => (gl >= 30 ? 1.96 : T95[Math.max(1, gl)]);

export type AnalisisPesos = {
  n: number;
  promedio: number;
  minimo: number;
  maximo: number;
  total: number;
  desviacion: number;
  cv: number; // %
  uniformidad: number; // % de aves dentro de ±10 % del promedio
  nivelUniformidad: "buena" | "regular" | "mala";
  nivelCv: "excelente" | "bueno" | "regular" | "alto";
  atipicos: { posicion: number; peso: number; desvio: number }[]; // fuera de ±25 %
  rangos: { desde: number; hasta: number; aves: number }[];
  errorLb: number; // ± del promedio con 95 % de confianza
  errorPct: number;
  promedioMin: number;
  promedioMax: number;
  muestraRecomendada: number; // aves para que el error sea ±2 %
  confiabilidad: "confiable" | "aceptable" | "poco confiable" | "insuficiente";
  librasVenta: { aves: number; estimado: number; minimo: number; maximo: number } | null;
  vsCurva: { referencia: number; diferenciaPct: number } | null;
  conclusiones: string[];
};

const r = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

export function analizarPesos(pesos: number[], opciones: { avesVivas?: number; pesoReferencia?: number } = {}): AnalisisPesos | null {
  const p = pesos.filter((x) => Number.isFinite(x) && x > 0);
  const n = p.length;
  if (!n) return null;
  const total = p.reduce((a, b) => a + b, 0);
  const prom = total / n;
  const sd = n > 1 ? Math.sqrt(p.reduce((s, x) => s + (x - prom) ** 2, 0) / (n - 1)) : 0;
  const cv = prom ? (sd / prom) * 100 : 0;
  const uniformidad = (p.filter((x) => Math.abs(x - prom) / prom <= 0.1000000001).length / n) * 100;
  const errorLb = n > 1 ? t95(n - 1) * sd / Math.sqrt(n) : 0;
  const errorPct = prom ? (errorLb / prom) * 100 : 0;
  const avesVivas = Math.max(0, Math.floor(opciones.avesVivas ?? 0));
  let muestraRecomendada = Math.max(30, Math.ceil((1.96 * cv / 2) ** 2));
  if (avesVivas) muestraRecomendada = Math.min(muestraRecomendada, avesVivas);

  const inicio = Math.floor(Math.min(...p) * 2) / 2;
  const fin = Math.max(...p);
  const rangos: AnalisisPesos["rangos"] = [];
  for (let d = inicio; d <= fin; d = r(d + 0.5)) rangos.push({ desde: d, hasta: r(d + 0.5), aves: p.filter((x) => x >= d && x < d + 0.5).length });

  const atipicos = p.map((x, i) => ({ posicion: i + 1, peso: r(x), desvio: r(((x - prom) / prom) * 100, 1) })).filter((a) => Math.abs(a.desvio) > 25);
  const nivelUniformidad = uniformidad >= 80 ? "buena" : uniformidad >= 70 ? "regular" : "mala";
  const nivelCv = cv < 8 ? "excelente" : cv < 10 ? "bueno" : cv < 12 ? "regular" : "alto";
  const confiabilidad = n < 10 ? "insuficiente" : errorPct <= 2 ? "confiable" : errorPct <= 4 ? "aceptable" : "poco confiable";

  const librasVenta = avesVivas ? { aves: avesVivas, estimado: r(avesVivas * prom), minimo: r(avesVivas * (prom - errorLb)), maximo: r(avesVivas * (prom + errorLb)) } : null;
  const vsCurva = opciones.pesoReferencia && opciones.pesoReferencia > 0 ? { referencia: r(opciones.pesoReferencia), diferenciaPct: r(((prom - opciones.pesoReferencia) / opciones.pesoReferencia) * 100, 1) } : null;

  const conclusiones: string[] = [];
  conclusiones.push(nivelUniformidad === "buena"
    ? `Lote parejo: ${r(uniformidad, 1)} % de las aves está cerca del promedio.`
    : nivelUniformidad === "regular"
      ? `Uniformidad regular (${r(uniformidad, 1)} %): hay aves bastante más chicas o grandes que el promedio.`
      : `Lote disparejo (${r(uniformidad, 1)} %): revisa comederos, bebederos, densidad y aves enfermas.`);
  if (confiabilidad === "insuficiente") conclusiones.push(`Solo ${n} aves: muy pocas para confiar en el promedio. Pesa al menos ${muestraRecomendada}.`);
  else if (confiabilidad === "confiable") conclusiones.push(`El promedio es confiable para la venta: el real está entre ${r(prom - errorLb)} y ${r(prom + errorLb)} lb.`);
  else conclusiones.push(`El promedio ${confiabilidad === "aceptable" ? "es aceptable" : "no es confiable todavía"}: el real puede estar entre ${r(prom - errorLb)} y ${r(prom + errorLb)} lb (±${r(errorPct, 1)} %). Para ±2 % pesa unas ${muestraRecomendada} aves.`);
  if (atipicos.length) conclusiones.push(`${atipicos.length} peso(s) muy fuera de lo normal (más de 25 %): revisa si se anotaron bien.`);
  if (vsCurva) conclusiones.push(`Frente a la curva (${vsCurva.referencia} lb hoy): ${vsCurva.diferenciaPct >= 0 ? "+" : ""}${vsCurva.diferenciaPct} %.`);

  return {
    n, promedio: r(prom, 3), minimo: r(Math.min(...p)), maximo: r(fin), total: r(total), desviacion: r(sd, 3), cv: r(cv, 1),
    uniformidad: r(uniformidad, 1), nivelUniformidad, nivelCv, atipicos, rangos, errorLb: r(errorLb, 3), errorPct: r(errorPct, 1),
    promedioMin: r(prom - errorLb), promedioMax: r(prom + errorLb), muestraRecomendada, confiabilidad, librasVenta, vsCurva, conclusiones,
  };
}
