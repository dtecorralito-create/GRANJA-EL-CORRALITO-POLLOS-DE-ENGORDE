// Accesos del lote agrupados (pantalla de accesos en celular) y título de cada sección.

export type IconoLote =
  | "diario" | "bajas" | "peso" | "preventa" | "alimentacion" | "tratamientos"
  | "ventas" | "gastos" | "ingresos" | "resumen" | "conversion" | "comova"
  | "reportes" | "bodega" | "registros" | "editar" | "cierre" | "simulador";

export type GrupoAccesos = { titulo: string; items: { texto: string; href: string; icono: IconoLote }[] };

export function accesosLote(base: string, admin: boolean): GrupoAccesos[] {
  const id = decodeURIComponent(base.replace(/^\/lotes\//, ""));
  const grupos: GrupoAccesos[] = [
    {
      titulo: "Registro del día",
      items: [
        { texto: "Registro diario", href: `${base}/control/diario`, icono: "diario" },
        { texto: "Bajas", href: `${base}/control/mortalidad`, icono: "bajas" },
        { texto: "Peso semanal", href: `${base}/control/pesos`, icono: "peso" },
        { texto: "Pesaje preventa", href: `${base}/control/preventa`, icono: "preventa" },
        { texto: "Alimentación", href: `${base}/control/alimentacion`, icono: "alimentacion" },
        { texto: "Tratamientos", href: `${base}/control/tratamientos`, icono: "tratamientos" },
      ],
    },
    {
      titulo: "Ventas y dinero",
      items: [
        { texto: "Ventas", href: `${base}/ventas`, icono: "ventas" },
        ...(admin
          ? [
              { texto: "Gastos", href: `${base}/gastos`, icono: "gastos" as const },
              { texto: "Ingresos", href: `${base}/ingresos`, icono: "ingresos" as const },
              { texto: "Simular precio", href: `/simulador?lote=${encodeURIComponent(id)}`, icono: "simulador" as const },
            ]
          : []),
      ],
    },
    {
      titulo: "Análisis",
      items: [
        { texto: "Resumen", href: `${base}/resumen`, icono: "resumen" },
        { texto: "Conversión", href: `${base}/control/conversion`, icono: "conversion" },
        { texto: "Cómo va", href: `${base}/control/como-va`, icono: "comova" },
        { texto: "Reportes", href: `${base}/reportes`, icono: "reportes" },
      ],
    },
    {
      titulo: "Gestión",
      items: [
        { texto: "Bodega", href: `${base}/alimento`, icono: "bodega" },
        { texto: "Registros", href: `/registros?lote=${encodeURIComponent(id)}`, icono: "registros" },
        ...(admin
          ? [
              { texto: "Editar lote", href: `${base}/editar`, icono: "editar" as const },
              { texto: "Cierre", href: `${base}/cierre`, icono: "cierre" as const },
            ]
          : []),
      ],
    },
  ];
  return grupos;
}

// Botón Registrar: lo que se anota en el día a día, dentro del lote elegido.
export function accesosRegistrar(base: string, admin: boolean): GrupoAccesos["items"] {
  return [
    { texto: "Alimento del día", href: `${base}/control/diario`, icono: "diario" },
    { texto: "Bajas", href: `${base}/control/mortalidad`, icono: "bajas" },
    { texto: "Peso semanal", href: `${base}/control/pesos`, icono: "peso" },
    { texto: "Venta", href: `${base}/ventas`, icono: "ventas" },
    { texto: "Pesaje preventa", href: `${base}/control/preventa`, icono: "preventa" },
    { texto: "Tratamiento", href: `${base}/control/tratamientos`, icono: "tratamientos" },
    { texto: "Bodega", href: `${base}/alimento`, icono: "bodega" },
    ...(admin
      ? [
          { texto: "Gasto", href: `${base}/gastos`, icono: "gastos" as const },
          { texto: "Ingreso extra", href: `${base}/ingresos`, icono: "ingresos" as const },
        ]
      : []),
  ];
}

const TITULOS: [RegExp, string][] = [
  [/\/control\/diario/, "Registro diario"],
  [/\/control\/mortalidad/, "Bajas"],
  [/\/control\/pesos/, "Peso semanal"],
  [/\/control\/preventa/, "Pesaje preventa"],
  [/\/control\/alimentacion/, "Alimentación"],
  [/\/control\/tratamientos/, "Tratamientos"],
  [/\/control\/conversion/, "Conversión"],
  [/\/control\/como-va/, "Cómo va el lote"],
  [/\/ventas/, "Ventas"],
  [/\/gastos/, "Gastos"],
  [/\/ingresos/, "Ingresos"],
  [/\/resumen/, "Resumen"],
  [/\/reportes/, "Reportes"],
  [/\/alimento/, "Bodega"],
  [/\/gestion/, "Gestión"],
  [/\/editar/, "Editar lote"],
  [/\/cierre/, "Cierre del lote"],
];

export function tituloSeccion(ruta: string): string {
  return TITULOS.find(([patron]) => patron.test(ruta))?.[1] ?? "Lote";
}
