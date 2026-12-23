// Menú general de la app: qué ve cada tipo de usuario y dónde. Lo usan la pantalla Más y el menú lateral.

export type NivelAcceso = "todos" | "admin" | "super";
export type EnlaceGeneral = { nombre: string; detalle: string; href: string; nivel: NivelAcceso; lateral?: boolean };

export const GRUPOS_MAS: { titulo: string; items: EnlaceGeneral[] }[] = [
  {
    titulo: "Registros y dinero",
    items: [
      { nombre: "Diario", detalle: "Alimento del día, elige el lote", href: "/diario", nivel: "todos" },
      { nombre: "Registros", detalle: "Busca y corrige cualquier registro", href: "/registros", nivel: "todos", lateral: true },
      { nombre: "Gastos compartidos", detalle: "Reparte un gasto entre lotes", href: "/gastos", nivel: "admin", lateral: true },
      { nombre: "Kárdex", detalle: "Consultar movimientos", href: "/kardex", nivel: "admin" },
      { nombre: "Capital", detalle: "Consultar caja y capital", href: "/capital", nivel: "admin" },
    ],
  },
  {
    titulo: "Herramientas",
    items: [
      { nombre: "Simulador de precio", detalle: "¿El precio por libra deja ganancia?", href: "/simulador", nivel: "admin", lateral: true },
      { nombre: "Calculadora", detalle: "Proyecta el alimento del lote", href: "/calculadora", nivel: "todos" },
      { nombre: "Calculadora de inversión", detalle: "Cuánto invertir, alimento por etapa, merma y retorno", href: "/calculadora/inversion", nivel: "super", lateral: true },
      { nombre: "Informes", detalle: "Consulta informes de producción", href: "/informes", nivel: "todos" },
      { nombre: "Avisos", detalle: "Pendientes de lotes y bodega", href: "/avisos", nivel: "todos", lateral: true },
      { nombre: "Guías", detalle: "Manejo por etapas y problemas comunes", href: "/guias", nivel: "todos", lateral: true },
    ],
  },
  {
    titulo: "Configuración",
    items: [
      { nombre: "Apariencia", detalle: "Colores y tamaño de letra", href: "/apariencia", nivel: "todos", lateral: true },
      { nombre: "Usuarios", detalle: "Administrar accesos", href: "/usuarios", nivel: "admin" },
      { nombre: "Parámetros", detalle: "Configurar valores de la granja", href: "/parametros", nivel: "admin" },
      { nombre: "Auditoría", detalle: "Usuarios, movimientos y actividad (solo tú)", href: "/auditoria", nivel: "super", lateral: true },
      { nombre: "Enviar aviso", detalle: "Notificación a los teléfonos del equipo (solo tú)", href: "/notificaciones", nivel: "super", lateral: true },
    ],
  },
];

export function gruposMas(admin: boolean, esSuper: boolean) {
  const puede = (nivel: NivelAcceso) => nivel === "todos" || (admin && (nivel === "admin" || esSuper));
  return GRUPOS_MAS.map((g) => ({ ...g, items: g.items.filter((i) => puede(i.nivel)) }));
}

export type Principal = "inicio" | "lotes" | "ventas" | "mas";

// Botón del menú principal que se marca según la pantalla abierta.
export function principalActivo(ruta: string): Principal {
  if (ruta === "/") return "inicio";
  if (ruta === "/lotes" || ruta.startsWith("/lotes/")) return "lotes";
  if (ruta === "/ventas" || ruta.startsWith("/ventas/")) return "ventas";
  return "mas";
}
