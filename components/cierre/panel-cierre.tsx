"use client";

import { useEffect, useState } from "react";
import { cerrarLote, reabrirLote } from "@/app/lotes/[id]/cierre/actions";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/shadcn/dialog";

type Props = { idLote: string; cerrado: boolean; foto: Record<string, unknown> | null; vivas: number; ventasPendientes: number; cobrosPendientes: number; fecha: string; };
const dinero = new Intl.NumberFormat("es-SV", { style: "currency", currency: "USD" });
const numero = new Intl.NumberFormat("es-SV", { maximumFractionDigits: 2 });

export function PanelCierre({ idLote, cerrado, foto, vivas, ventasPendientes, cobrosPendientes, fecha }: Props) {
  const [confirmar, setConfirmar] = useState(false);
  const [idOperacion, setIdOperacion] = useState("");
  useEffect(() => { if (cerrado) setIdOperacion(crypto.randomUUID()); }, [cerrado]);
  return <section className="tarjeta space-y-4 p-4 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">{cerrado ? "Foto del cierre" : "Revisión antes del cierre"}</h2><button type="button" onClick={() => window.print()} className="min-h-12 rounded-lg border px-4">Imprimir</button></div>
    {!cerrado && <ul className="space-y-2 text-sm"><li>{ventasPendientes ? `Faltan resolver ${ventasPendientes} venta(s) en progreso.` : "✓ No hay ventas en progreso."}</li><li>{vivas ? `Quedan ${numero.format(vivas)} aves vivas; puede registrarlas como ajuste de cierre.` : "✓ No quedan aves vivas."}</li><li>{cobrosPendientes > 0 ? `Cobros pendientes: ${dinero.format(cobrosPendientes)}.` : "✓ No hay cobros pendientes."}</li><li>Confirma que todos los gastos del lote están registrados.</li></ul>}
    {foto && <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(foto).map(([key, value]) => <div key={key} className="rounded-xl border bg-white/60 p-3"><dt className="text-sm text-muted-foreground">{key.replaceAll("_", " ")}</dt><dd className="tabular-nums text-lg font-semibold">{typeof value === "number" && /ingreso|costo|utilidad|gasto/.test(key) ? dinero.format(value) : numero.format(Number(value) || 0)}</dd></div>)}</dl>}
    {!cerrado && <Dialog open={confirmar} onOpenChange={(open) => { setConfirmar(open); if (open) setIdOperacion(crypto.randomUUID()); }}><DialogTrigger asChild><button type="button" disabled={ventasPendientes > 0} className="min-h-12 w-full rounded-xl bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-50">Cerrar lote</button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Confirmar cierre del lote</DialogTitle><DialogDescription>Se guardará una foto final de los resultados y costos.</DialogDescription></DialogHeader><form action={cerrarLote} className="space-y-4"><input type="hidden" name="id_lote" value={idLote}/><input type="hidden" name="id_operacion" value={idOperacion}/><label className="block text-sm">Fecha de cierre<input className="mt-1 block min-h-12 w-full rounded-lg border px-3 text-base" type="date" name="fecha_cierre" defaultValue={fecha} required/></label>{vivas > 0 && <label className="flex min-h-12 items-center gap-3"><input type="checkbox" name="forzar"/> Confirmo registrar {numero.format(vivas)} aves como ajuste final</label>}<DialogFooter><DialogClose asChild><button type="button" className="min-h-12 rounded-xl border px-4">Cancelar</button></DialogClose><button className="min-h-12 flex-1 rounded-xl bg-primary px-4 font-semibold text-primary-foreground">Confirmar cierre</button></DialogFooter></form></DialogContent></Dialog>}
    {cerrado && <form action={reabrirLote} className="space-y-3 border-t pt-4"><h3 className="font-semibold">Reabrir lote</h3><input type="hidden" name="id_lote" value={idLote}/><input type="hidden" name="id_operacion" value={idOperacion}/><label className="block text-sm">Motivo<textarea name="motivo" required minLength={4} className="mt-1 min-h-24 w-full rounded-lg border p-3 text-base"/></label><button type="submit" className="min-h-12 w-full rounded-xl border px-4 font-semibold">Reabrir conservando el historial</button></form>}
  </section>;
}
