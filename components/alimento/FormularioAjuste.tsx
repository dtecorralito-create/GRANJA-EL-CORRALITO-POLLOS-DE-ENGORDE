"use client";

import { useState } from "react";
import { registrarAjuste } from "@/app/lotes/[id]/alimento/actions";
import { TIPOS_ALIMENTO } from "@/lib/alimento";

const MOTIVOS = ["Pérdida o daño", "Devolución al proveedor", "Venta"] as const;

// Sacar alimento de bodega sin entregarlo a un lote: pérdida, devolución o venta (solo admin).
export function FormularioAjuste({ idLote, fecha, stock, costos, lotesActivos, lbPorBulto, idOperacion }: { idLote: string; fecha: string; stock: Record<string, number>; costos: Record<string, number | null>; lotesActivos: number; lbPorBulto: number; idOperacion: string }) {
  const [tipo, setTipo] = useState<string>(TIPOS_ALIMENTO.find((t) => (stock[t] ?? 0) > 0) ?? TIPOS_ALIMENTO[0]);
  const [motivo, setMotivo] = useState<(typeof MOTIVOS)[number]>("Pérdida o daño");
  const [cantidad, setCantidad] = useState("");
  const [unidad, setUnidad] = useState<"lb" | "bulto">("lb");
  const saldo = stock[tipo] ?? 0;
  const lb = (Number(cantidad) || 0) * (unidad === "bulto" ? lbPorBulto : 1);
  const quedan = saldo - lb;
  const valorPerdida = lb * (costos[tipo] ?? 0);
  const campo = "min-h-12 w-full rounded-xl border border-gray-300 bg-white px-3 text-base";
  return (
    <section className="tarjeta space-y-3 p-4">
      <h2 className="text-lg font-semibold text-gray-900">Sacar alimento de bodega</h2>
      <p className="text-sm text-gray-700">Para alimento que se perdió, no sirvió, se devolvió al proveedor o se vendió. No se carga a ningún lote.</p>
      <form action={registrarAjuste} className="grid gap-3 sm:grid-cols-2">
        <input type="hidden" name="id_lote" value={idLote} />
        <input type="hidden" name="id_operacion" value={idOperacion} />
        <label className="grid gap-1 font-medium text-gray-900">Fecha<input type="date" name="fecha" defaultValue={fecha} max={fecha} required className={campo} /></label>
        <label className="grid gap-1 font-medium text-gray-900">Motivo
          <select name="motivo" value={motivo} onChange={(e) => setMotivo(e.target.value as (typeof MOTIVOS)[number])} className={campo}>{MOTIVOS.map((m) => <option key={m}>{m}</option>)}</select>
        </label>
        <label className="grid gap-1 font-medium text-gray-900">Tipo de alimento
          <select name="tipo_alimento" value={tipo} onChange={(e) => setTipo(e.target.value)} className={campo}>{TIPOS_ALIMENTO.map((t) => <option key={t} value={t}>{t} ({(stock[t] ?? 0).toFixed(2)} lb)</option>)}</select>
        </label>
        <div className="grid grid-cols-[1fr_auto] items-end gap-2">
          <label className="grid gap-1 font-medium text-gray-900">Cantidad<input name="cantidad" type="number" inputMode="decimal" min="0.01" step="any" required value={cantidad} onChange={(e) => setCantidad(e.target.value)} className={campo} /></label>
          <select name="unidad" value={unidad} onChange={(e) => setUnidad(e.target.value as "lb" | "bulto")} className={campo} aria-label="Unidad"><option value="lb">lb</option><option value="bulto">bultos</option></select>
        </div>
        <input type="hidden" name="lb_por_bulto" value={lbPorBulto} />
        {motivo === "Pérdida o daño" && <>
          <label className="grid gap-1 font-medium text-gray-900 sm:col-span-2">Repartir el costo entre los lotes activos
            <select name="criterio" defaultValue="aves_vivas" className={campo}><option value="aves_vivas">Por aves vivas</option><option value="partes_iguales">Partes iguales</option></select>
          </label>
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 sm:col-span-2">
            {lotesActivos > 0
              ? `Valor de la pérdida: $${valorPerdida.toFixed(2)} (al costo promedio de compra). Se cargará como gasto "Pérdida de alimento" a ${lotesActivos} lote(s) activo(s).`
              : "No hay lotes activos: se saca de bodega, pero el costo no se carga a ningún lote."}
          </p>
        </>}
        {motivo !== "Pérdida o daño" && <>
          <label className="grid gap-1 font-medium text-gray-900">{motivo === "Venta" ? "Monto cobrado" : "Dinero devuelto (si hubo)"}<input name="monto" type="number" inputMode="decimal" min="0" step="0.01" placeholder="USD" className={campo} /></label>
          <label className="grid gap-1 font-medium text-gray-900">{motivo === "Venta" ? "Cliente" : "Proveedor"}<input name="contraparte" className={campo} /></label>
        </>}
        <label className="grid gap-1 font-medium text-gray-900 sm:col-span-2">Observación<input name="obs" className={campo} placeholder="Ej.: alimento húmedo, el pollo no lo comió" /></label>
        <p aria-live="polite" className={`tabular-nums sm:col-span-2 ${quedan < 0 ? "font-semibold text-red-700" : "text-gray-800"}`}>
          {quedan < 0 ? `Solo hay ${saldo.toFixed(2)} lb de ${tipo} en bodega.` : `Saldrán ${lb.toFixed(2)} lb. Quedarán ${quedan.toFixed(2)} lb (${(quedan / lbPorBulto).toFixed(2)} bultos) de ${tipo}.`}
        </p>
        <button type="submit" disabled={quedan < 0 || lb <= 0} className="min-h-12 rounded-full bg-emerald-600 font-semibold text-white disabled:opacity-50 sm:col-span-2">Sacar de bodega</button>
      </form>
    </section>
  );
}
