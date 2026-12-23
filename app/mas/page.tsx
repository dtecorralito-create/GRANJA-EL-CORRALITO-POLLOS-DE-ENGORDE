import { ActivarAvisos } from "@/components/avisos/ActivarAvisos";
import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { salir } from "@/app/cuenta-inactiva/actions";

const accesos = [
  { nombre: "Calculadora", detalle: "Proyecta el alimento del lote", href: "/calculadora" },
  { nombre: "Guías", detalle: "Manejo por etapas y problemas comunes", href: "/guias" },
  { nombre: "Avisos", detalle: "Pendientes de lotes y bodega", href: "/avisos" },
  { nombre: "Apariencia", detalle: "Colores y tamaño de letra", href: "/apariencia" },
  { nombre: "Informes", detalle: "Consulta informes de producción", href: "/informes" },
];

const administracion = [
  { nombre: "Simulador de precio", detalle: "¿El precio por libra deja ganancia?", href: "/simulador" },
  { nombre: "Usuarios", detalle: "Administrar accesos", href: "/usuarios" },
  { nombre: "Parámetros", detalle: "Configurar valores de la granja", href: "/parametros" },
  { nombre: "Kárdex", detalle: "Consultar movimientos", href: "/kardex" },
  { nombre: "Capital", detalle: "Consultar caja y capital", href: "/capital" },
];

function ListaAccesos({ elementos }: { elementos: typeof accesos }) {
  return <div className="grid gap-3 sm:grid-cols-2">{elementos.map((item) => <Link className="tarjeta flex min-h-20 items-center justify-between gap-3 p-4 transition hover:border-slate-300" href={item.href} key={item.nombre}><span><strong className="block text-slate-900">{item.nombre}</strong><span className="mt-1 block text-sm text-slate-600">{item.detalle}</span></span><span className="text-xl text-slate-500" aria-hidden="true">›</span></Link>)}</div>;
}

export default async function Mas() {
  const { perfil } = await exigirUsuario();
  return <main className="mx-auto max-w-4xl space-y-7 p-4 pb-24 sm:p-8"><header><h1 className="text-2xl font-semibold text-slate-900">Más</h1><p className="mt-1 text-slate-600">Herramientas y accesos de la granja.</p></header><section className="space-y-3"><h2 className="text-lg font-semibold">Herramientas</h2><ListaAccesos elementos={accesos} /></section>{Boolean((perfil as { es_super?: boolean }).es_super) && <section className="space-y-3"><h2 className="text-lg font-semibold">Superadministrador</h2><ListaAccesos elementos={[{ nombre: "Calculadora de inversión", detalle: "Cuánto invertir, alimento por etapa, merma y retorno", href: "/calculadora/inversion" }]} /></section>}{perfil.rol === "admin" && <section className="space-y-3"><h2 className="text-lg font-semibold">Administración</h2><ListaAccesos elementos={perfil.es_super ? [...administracion, { nombre: "Auditoría", detalle: "Usuarios, movimientos y actividad (solo tú)", href: "/auditoria" }, { nombre: "Enviar aviso", detalle: "Notificación a los teléfonos del equipo (solo tú)", href: "/notificaciones" }] : administracion} /></section>}<ActivarAvisos /><form action={salir}><button className="min-h-12 rounded-lg border border-slate-300 bg-card px-5 font-medium text-slate-800">Cerrar sesión</button></form></main>;
}
