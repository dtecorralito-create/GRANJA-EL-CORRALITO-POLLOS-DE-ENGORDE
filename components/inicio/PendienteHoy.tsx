import Link from "next/link";
import { CalendarClock, ChevronRight, CircleCheck, ClipboardList, Scale, ShoppingCart, TrendingUp, Truck } from "lucide-react";
import type { Pendiente } from "@/lib/resumen-lote";

const ICONOS = { sacrificio: CalendarClock, diario: ClipboardList, peso: Scale, autorizar: ShoppingCart, ingreso: TrendingUp, entregar: Truck } as const;

export function PendienteHoy({ pendientes, fallo = false }: { pendientes: Pendiente[]; fallo?: boolean }) {
  return <section aria-labelledby="titulo-pendiente" className="space-y-3"><h2 id="titulo-pendiente" className="text-xl font-bold">Pendiente hoy</h2>
    {fallo ? <p role="alert" className="aviso aviso-error">No se pudieron revisar los pendientes de hoy.</p>
      : pendientes.length ? <ul className="tarjeta m-0 list-none divide-y divide-gray-200 !p-0 xl:grid xl:grid-cols-2 xl:divide-y-0">{pendientes.map((p) => {
        const Icono = ICONOS[p.tipo];
        return <li key={p.id}><Link href={p.href} className="flex min-h-16 items-center gap-3 px-4 py-3 text-gray-900 no-underline hover:bg-gray-50"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800"><Icono size={21} aria-hidden="true" /></span><span className="min-w-0 flex-1"><strong className="block">{p.titulo}</strong><span className="block text-sm text-gray-600 [overflow-wrap:anywhere]">{p.detalle}</span></span><ChevronRight size={20} className="shrink-0 text-gray-500" aria-hidden="true" /></Link></li>;
      })}</ul>
      : <p className="tarjeta m-0 flex items-center gap-3"><CircleCheck size={22} className="shrink-0 text-green-700" aria-hidden="true" />Todo al día. No hay nada pendiente.</p>}
  </section>;
}
