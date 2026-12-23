"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft, BarChart3, Calculator, BookOpen, ClipboardList, FileText, FolderLock, Gauge, HeartPulse,
  Pencil, Pill, Repeat, Scale, ShoppingCart, Sprout, TrendingUp, Wallet, Warehouse, Weight,
} from "lucide-react";
import { accesosLote, tituloSeccion } from "@/lib/nav-lote";

const ICONOS = {
  diario: ClipboardList, bajas: HeartPulse, peso: Scale, preventa: Weight, alimentacion: Sprout,
  tratamientos: Pill, ventas: ShoppingCart, gastos: Wallet, ingresos: TrendingUp, resumen: BarChart3,
  conversion: Repeat, comova: Gauge, reportes: FileText, bodega: Warehouse, registros: BookOpen,
  editar: Pencil, cierre: FolderLock, simulador: Calculator,
} as const;

// Navegación del lote (celular y computadora): pantalla de accesos en la ficha y barra corta en las secciones.
export function NavLoteMovil({ id, genetica, estado, admin }: { id: string; genetica: string; estado: string; admin: boolean }) {
  const pathname = usePathname();
  const base = `/lotes/${encodeURIComponent(id)}`;
  const enFicha = pathname === base || decodeURIComponent(pathname) === `/lotes/${id}`;

  if (!enFicha) {
    return (
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-gray-200 bg-card px-4 py-3">
        <Link href={base} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 text-gray-800" aria-label="Volver al lote">
          <ArrowLeft size={20} />
        </Link>
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-gray-600">{id}</p>
          <p className="truncate text-base font-semibold text-gray-900">{tituloSeccion(pathname)}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 px-4 pt-4 lg:px-0">
      <section className="rounded-2xl border border-gray-200 bg-card p-4">
        <h1 className="text-lg font-bold text-gray-900 break-all">{id}</h1>
        <p className="mt-1 flex items-center gap-2 text-sm text-gray-700">
          Raza: {genetica}
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">{estado}</span>
        </p>
        <Link href={`${base}/control/diario`} className="mt-4 flex min-h-12 w-full items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">
          Registrar diario
        </Link>
      </section>
      {accesosLote(base, admin).map((grupo) => (
        <section key={grupo.titulo}>
          <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-gray-600">{grupo.titulo}</h2>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
            {grupo.items.map((item) => {
              const Icono = ICONOS[item.icono];
              return (
                <Link key={item.href} href={item.href} className="flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-card p-2 text-center">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-800"><Icono size={21} /></span>
                  <span className="text-[13px] font-medium leading-tight text-gray-900">{item.texto}</span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
