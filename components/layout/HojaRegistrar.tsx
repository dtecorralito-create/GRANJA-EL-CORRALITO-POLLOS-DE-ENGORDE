"use client";

import Link from "next/link";
import { useState } from "react";
import { ClipboardList, HeartPulse, Pill, Scale, ShoppingCart, TrendingUp, Wallet, Warehouse, Weight } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/shadcn/sheet";
import { accesosRegistrar } from "@/lib/nav-lote";

export type LoteMenu = { id: string; galpon: string | null; dia: number; diasObjetivo: number };

const ICONOS = { diario: ClipboardList, bajas: HeartPulse, peso: Scale, preventa: Weight, ventas: ShoppingCart, tratamientos: Pill, bodega: Warehouse, gastos: Wallet, ingresos: TrendingUp } as const;

// Elige el lote y qué registrar. Con varios lotes no se marca ninguno por defecto (salvo que ya estés dentro de uno),
// para no guardar por accidente en el lote equivocado.
export function HojaRegistrar({ abierta, cerrar, lotes, loteActual, admin }: { abierta: boolean; cerrar: () => void; lotes: LoteMenu[]; loteActual: string; admin: boolean }) {
  return <Sheet open={abierta} onOpenChange={(si) => { if (!si) cerrar(); }}>
    <SheetContent side="bottom" className="mx-auto max-h-[92dvh] max-w-xl gap-0 rounded-t-3xl border border-gray-200 bg-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
      <Contenido cerrar={cerrar} lotes={lotes} loteActual={loteActual} admin={admin} />
    </SheetContent>
  </Sheet>;
}

function Contenido({ cerrar, lotes, loteActual, admin }: { cerrar: () => void; lotes: LoteMenu[]; loteActual: string; admin: boolean }) {
  const [elegido, setElegido] = useState(() => lotes.find((l) => l.id === loteActual)?.id ?? (lotes.length === 1 ? lotes[0].id : ""));
  const opciones = accesosRegistrar(`/lotes/${encodeURIComponent(elegido)}`, admin);

  if (!lotes.length) return <>
    <SheetTitle className="mb-2 pr-10 text-xl font-bold">No hay lotes activos</SheetTitle>
    <SheetDescription className="text-base text-gray-600">{admin ? "Crea un lote para empezar a registrar." : "Cuando se inicie un lote podrás registrar aquí."}</SheetDescription>
    {admin && <Link href="/lotes/nuevo" onClick={cerrar} className="boton mt-4">Nuevo lote</Link>}
  </>;

  return <>
    <SheetTitle className="mb-1 pr-10 text-xl font-bold">¿Qué vas a registrar?</SheetTitle>
    <SheetDescription className="mb-3 text-base text-gray-600">{elegido ? "Se guardará en el lote marcado." : "Primero elige el lote."}</SheetDescription>
    <div role="group" aria-label="Lote" className="mb-4 grid gap-2 sm:grid-cols-2">{lotes.map((l) => <button key={l.id} type="button" aria-pressed={elegido === l.id} onClick={() => setElegido(l.id)}
      className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left ${elegido === l.id ? "border-emerald-700 bg-emerald-50" : "border-gray-200 bg-card"}`}>
      <strong className="block text-sm text-gray-900 [overflow-wrap:anywhere]">{l.id}</strong>
      <span className="text-sm text-gray-700">{l.galpon ? `${/^galp/i.test(l.galpon) ? "" : "Galpón "}${l.galpon} · ` : ""}Día {l.dia}</span>
    </button>)}</div>
    <div className="grid grid-cols-3 gap-2">{opciones.map((o) => {
      const Icono = ICONOS[o.icono as keyof typeof ICONOS];
      const clase = "flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-card p-2 text-center text-sm font-semibold text-gray-900 no-underline";
      const dentro = <><span className="grid size-11 place-items-center rounded-full bg-emerald-100 text-emerald-800"><Icono size={21} aria-hidden="true" /></span>{o.texto}</>;
      return elegido ? <Link key={o.texto} href={o.href} onClick={cerrar} className={clase}>{dentro}</Link> : <button key={o.texto} type="button" disabled className={`${clase} cursor-not-allowed opacity-50`}>{dentro}</button>;
    })}</div>
  </>;
}
