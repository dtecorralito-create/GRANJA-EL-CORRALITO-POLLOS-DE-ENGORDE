"use client";

import { useRouter } from "next/navigation";

export type OpcionLoteVenta = { id: string; codigo: string; dia: number; avesVivas: number };

export function SelectorLoteVenta({ lotes, seleccionado, destino }: { lotes: OpcionLoteVenta[]; seleccionado?: string; destino: "lote" | "global" }) {
  const router = useRouter();
  return <label className="mb-4 block space-y-1"><span className="text-sm font-medium">Lote</span><select className="min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base" value={seleccionado ?? ""} onChange={(evento) => {
    const id = evento.target.value;
    if (!id) return;
    router.push(destino === "global" ? `/lotes/${encodeURIComponent(id)}/ventas?nueva=1` : `/lotes/${encodeURIComponent(id)}/ventas?nueva=1`);
  }}><option value="" disabled>Selecciona un lote activo</option>{lotes.map((lote) => <option key={lote.id} value={lote.id}>{lote.codigo} · Día {lote.dia} · {lote.avesVivas} aves vivas</option>)}</select></label>;
}
