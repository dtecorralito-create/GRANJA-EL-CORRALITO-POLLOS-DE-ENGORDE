"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { TIPOS_VENTA } from "@/lib/ventas-lista";

type Filtros = { tipo: string; lote: string; filtro: string };

export function FiltrosVentas({ valor, lotes, estados }: { valor: Filtros; lotes: { id: string; nombre: string }[]; estados: string[] }) {
  const router = useRouter();
  const [cargando, iniciar] = useTransition();
  const ir = (cambio: Partial<Filtros>) => {
    const f = { ...valor, ...cambio }, p = new URLSearchParams();
    if (f.tipo !== "Todos") p.set("tipo", f.tipo);
    if (f.lote !== "Todos") p.set("lote", f.lote);
    if (f.filtro !== "Todas") p.set("filtro", f.filtro);
    iniciar(() => router.replace(p.size ? `/ventas?${p}` : "/ventas", { scroll: false }));
  };
  const campo = "mt-1 min-h-12 w-full rounded-xl border border-gray-400 bg-card px-3 text-base text-gray-900";
  return <div aria-busy={cargando} className={`grid gap-3 sm:grid-cols-2 ${cargando ? "opacity-60" : ""}`}>
    <div role="group" aria-label="Tipo de venta" className="flex rounded-xl border border-gray-200 bg-gray-50 p-1 sm:col-span-2">{TIPOS_VENTA.map((t) => <button key={t} type="button" aria-pressed={valor.tipo === t} onClick={() => ir({ tipo: t })} className={`min-h-11 flex-1 rounded-lg px-1 font-semibold ${valor.tipo === t ? "bg-primary text-primary-foreground" : "text-gray-900"}`}>{t === "Todos" ? "Todas" : t}</button>)}</div>
    <label className="font-semibold">Lote<select className={campo} value={valor.lote} onChange={(e) => ir({ lote: e.target.value })}><option value="Todos">Todos</option>{lotes.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}</select></label>
    <label className="font-semibold">Estado<select className={campo} value={valor.filtro} onChange={(e) => ir({ filtro: e.target.value })}>{estados.map((e) => <option key={e}>{e}</option>)}</select></label>
  </div>;
}
