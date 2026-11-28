import { z } from "zod";

export const ZONA_HORARIA = "America/El_Salvador";
export const PARAMETROS_ETAPA = {
  preinicialHasta: 7,
  inicialHasta: 21,
  diasFinalizador: 5,
  diasObjetivoDefault: 45,
  edadIngresoDias: 1,
};
export const GENETICAS = [
  "Cobb 500",
  "Ross 308",
  "Hubbard",
  "Arbor Acres",
] as const;
export type Etapa = "Preinicial" | "Inicial" | "Engorde" | "Finalizador";
export type Lote = {
  id_lote: string;
  fecha_ingreso: string;
  genetica: string;
  aves_iniciales: number;
  dias_objetivo: number | null;
  estado: string;
  fecha_cierre: string | null;
  galpon: string | null;
  area_m2: number | null;
  proveedor: string | null;
  peso_inicial_lb: number | null;
  costo_pollito_total: number | null;
  obs: string | null;
};
export function puedeReducirAves(
  nuevas: number,
  bajas: number,
  vendidas: number,
): boolean {
  return nuevas >= bajas + vendidas;
}

export function costoPollitoPorAve(costoTotal: number, avesIniciales: number): number {
  return avesIniciales > 0 ? costoTotal / avesIniciales : 0;
}

export function codigoGenetica(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
export function generarIdLote(
  fechaIngresoISO: string,
  genetica: string,
  existentes: string[],
): string {
  const base = `LOTE-${fechaIngresoISO}-${codigoGenetica(genetica)}`;
  const usados = new Set(existentes.map((id) => id.toUpperCase()));
  if (!usados.has(base.toUpperCase())) return base;
  let n = 2;
  while (usados.has(`${base}-${n}`.toUpperCase())) n += 1;
  return `${base}-${n}`;
}
function diasEntre(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round(
    (Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000,
  );
}
export function edadLote(
  fechaIngreso: string,
  fechaRef: string,
  edadIngresoDias = 1,
): number {
  return Math.max(0, diasEntre(fechaIngreso, fechaRef) + edadIngresoDias);
}
export type ParametrosEtapa = { preinicialHasta?: number; inicialHasta?: number; diasFinalizador?: number; diasObjetivoDefault?: number };
export function etapaDeDia(dia: number, diasObjetivo: number, params: ParametrosEtapa = {}): Etapa {
  if (dia <= (params.preinicialHasta ?? PARAMETROS_ETAPA.preinicialHasta)) return "Preinicial";
  if (dia <= (params.inicialHasta ?? PARAMETROS_ETAPA.inicialHasta)) return "Inicial";
  if (dia > diasObjetivo - (params.diasFinalizador ?? PARAMETROS_ETAPA.diasFinalizador)) return "Finalizador";
  return "Engorde";
}
export function etapas(n: number, params: ParametrosEtapa = {}) {
  const pre = params.preinicialHasta ?? PARAMETROS_ETAPA.preinicialHasta;
  const ini = params.inicialHasta ?? PARAMETROS_ETAPA.inicialHasta;
  const fin = params.diasFinalizador ?? PARAMETROS_ETAPA.diasFinalizador;
  return [
    { etapa: "Preinicial" as Etapa, desde: 1, hasta: pre },
    { etapa: "Inicial" as Etapa, desde: pre + 1, hasta: ini },
    { etapa: "Engorde" as Etapa, desde: ini + 1, hasta: Math.max(ini + 1, n - fin) },
    { etapa: "Finalizador" as Etapa, desde: Math.max(ini + 2, n - fin + 1), hasta: n },
  ];
}
export function hoyGranja(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA_HORARIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
export function tarjetaLote(
  lote: Lote,
  hoyISO: string,
  conteos = { bajas: 0, vendidas: 0 },
  parametros: ParametrosEtapa = {},
) {
  const diasObjetivo =
    lote.dias_objetivo ?? parametros.diasObjetivoDefault ?? PARAMETROS_ETAPA.diasObjetivoDefault;
  const fechaRef =
    lote.estado === "Cerrado" && lote.fecha_cierre ? lote.fecha_cierre : hoyISO;
  const dia = edadLote(lote.fecha_ingreso, fechaRef);
  const etapa = etapaDeDia(dia, diasObjetivo, parametros);
  const tramos = etapas(diasObjetivo, parametros);
  const actual = tramos.findIndex((t) => t.etapa === etapa);
  const siguiente = tramos[actual + 1];
  const fechaSacrificio = new Date(
    Date.UTC(
      ...(lote.fecha_ingreso
        .split("-")
        .map(Number)
        .map((v: number, i: number) => (i === 1 ? v - 1 : v)) as [
        number,
        number,
        number,
      ]),
    ) +
      (diasObjetivo - 1) * 86400000,
  )
    .toISOString()
    .slice(0, 10);
  return {
    dia,
    diasObjetivo,
    faltan: Math.max(0, diasObjetivo - dia),
    etapa,
    siguienteEtapa: siguiente
      ? { etapa: siguiente.etapa, enDias: Math.max(0, siguiente.desde - dia) }
      : null,
    fechaSacrificio,
    avesVivas: Math.max(
      0,
      lote.aves_iniciales - conteos.bajas - conteos.vendidas,
    ),
    bajas: conteos.bajas,
    avesIniciales: lote.aves_iniciales,
    porcentajeAvance: Math.min(100, (dia / diasObjetivo) * 100),
  };
}
const esquemaNuevo = z.object({
  fecha_ingreso: z
    .string()
    .refine(
      (v) =>
        /^\d{4}-\d{2}-\d{2}$/.test(v) &&
        !Number.isNaN(Date.parse(`${v}T00:00:00Z`)),
    ),
  aves_iniciales: z.coerce.number().int().min(1).max(1000000),
  genetica: z.enum(GENETICAS),
  dias_objetivo: z.coerce.number().int().min(20).max(90),
  galpon: z.string().optional(),
  area_m2: z.coerce.number().positive().optional().or(z.literal("")),
  costo_pollito_total: z.coerce.number().min(0).default(0),
  proveedor: z.string().optional(),
  peso_inicial: z.coerce.number().nonnegative().optional().or(z.literal("")),
  unidad_peso: z.enum(["lb", "g"]).default("lb"),
  obs: z.string().optional(),
});
export function validarNuevoLote(datos: Record<string, unknown>) {
  const parsed = esquemaNuevo.safeParse(datos);
  if (!parsed.success)
    return {
      ok: false as const,
      errores: parsed.error.issues.map(
        (e) => `${String(e.path[0] ?? "Dato")}: dato inválido.`,
      ),
    };
  const d = parsed.data;
  if (d.fecha_ingreso > hoyGranja())
    return {
      ok: false as const,
      errores: ["La fecha de ingreso no puede ser futura."],
    };
  const peso =
    d.peso_inicial === "" || d.peso_inicial === undefined
      ? undefined
      : d.unidad_peso === "g"
        ? Math.round((Number(d.peso_inicial) / 453.59237) * 100) / 100
        : Number(d.peso_inicial);
  return {
    ok: true as const,
    datos: {
      ...d,
      area_m2: d.area_m2 === "" ? undefined : d.area_m2,
      peso_inicial_lb: peso,
      peso_inicial: undefined,
      unidad_peso: undefined,
    },
  };
}
