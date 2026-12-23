// Traduce una ruta de la app (con o sin filtros) a un nombre de pantalla entendible.

const SECCIONES_LOTE: Record<string, string> = {
  "": "Ficha",
  ventas: "Ventas",
  gastos: "Gastos",
  ingresos: "Ingresos",
  gestion: "Gestión",
  resumen: "Resumen",
  reportes: "Reportes",
  alimento: "Bodega",
  editar: "Editar lote",
  cierre: "Cierre",
  "control/diario": "Registro diario",
  "control/mortalidad": "Bajas",
  "control/pesos": "Peso semanal",
  "control/preventa": "Pesaje preventa",
  "control/alimentacion": "Alimentación",
  "control/tratamientos": "Tratamientos",
  "control/conversion": "Conversión",
  "control/como-va": "Cómo va",
};

const GENERALES: Record<string, string> = {
  "/": "Inicio",
  "/diario": "Diario",
  "/ventas": "Ventas (general)",
  "/registros": "Registros",
  "/mas": "Más",
  "/avisos": "Avisos",
  "/guias": "Guías",
  "/calculadora": "Calculadora",
  "/informes": "Informes",
  "/kardex": "Kárdex",
  "/capital": "Capital",
  "/parametros": "Parámetros",
  "/referencia": "Curva de referencia",
  "/usuarios": "Usuarios",
  "/gastos": "Gastos compartidos",
  "/auditoria": "Auditoría",
  "/notificaciones": "Enviar aviso",
  "/lotes/nuevo": "Nuevo lote",
  "/lotes": "Lotes",
  "/apariencia": "Apariencia",
  "/simulador": "Simulador de precio",
  "/calculadora/inversion": "Calculadora de inversión",
};

const ETIQUETAS_FILTRO: Record<string, string> = { lote: "lote", tipo: "tipo", desde: "desde", hasta: "hasta", q: "búsqueda", filtro: "filtro", tab: "pestaña", ver: "vista" };

export function nombrePantalla(rutaCompleta: string): string {
  const [ruta, consulta = ""] = rutaCompleta.split("?");
  let nombre: string;
  const lote = ruta.match(/^\/lotes\/([^/]+)\/?(.*)$/);
  const registro = ruta.match(/^\/registros\/([^/]+)\/([^/]+)$/);
  if (ruta !== "/lotes/nuevo" && lote) {
    const seccion = SECCIONES_LOTE[lote[2]] ?? lote[2];
    nombre = `Lote ${decodeURIComponent(lote[1])} › ${seccion}`;
  } else if (registro) {
    nombre = `Registros › detalle de ${registro[1]}`;
  } else {
    nombre = GENERALES[ruta] ?? ruta;
  }
  const filtros = [...new URLSearchParams(consulta).entries()]
    .filter(([clave, valor]) => valor && ETIQUETAS_FILTRO[clave])
    .map(([clave, valor]) => `${ETIQUETAS_FILTRO[clave]}: ${valor}`);
  return filtros.length ? `${nombre} (${filtros.join(", ")})` : nombre;
}
