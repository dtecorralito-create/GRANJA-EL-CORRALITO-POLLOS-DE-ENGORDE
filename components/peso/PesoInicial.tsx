"use client";

import { useMemo, useState } from "react";
import { GRAMOS_POR_LIBRA } from "@/lib/alimento";
import { calcularMuestraInicial } from "@/lib/peso-control";
import { Campo, CampoNumero } from "@/components/ui";

export default function PesoInicial({ idOperacion }: { idOperacion: string }) {
  const [aves, setAves] = useState("10");
  const [total, setTotal] = useState("");
  const [unidad, setUnidad] = useState<"g" | "lb">("g");
  const promedioLb = useMemo(() => {
    const peso = Number(total);
    const cantidad = Number(aves);
    if (!(peso > 0 && cantidad > 0)) return null;
    return calcularMuestraInicial(peso, cantidad, unidad).promedioLb;
  }, [aves, total, unidad]);
  return <div className="campo-completo space-y-3 rounded-xl border p-4">
    <h2 className="text-lg font-semibold">Primer control de peso</h2>
    <input type="hidden" name="id_operacion" value={idOperacion} />
    <CampoNumero etiqueta="Aves de la muestra" unidad="aves" name="aves_muestra" type="number" min="1" step="1" inputMode="numeric" value={aves} onChange={(e) => setAves(e.target.value)} required />
    <CampoNumero etiqueta="Peso total de la muestra" unidad={unidad} name="peso_total" type="number" min="0" step="any" inputMode="decimal" value={total} onChange={(e) => setTotal(e.target.value)} required />
    <Campo etiqueta="Unidad del peso"><select name="unidad_peso" value={unidad} onChange={(e) => setUnidad(e.target.value as "g" | "lb")} className="w-full text-base"><option value="g">Gramos (g)</option><option value="lb">Libras (lb)</option></select></Campo>
    <p aria-live="polite" className="tabular-nums text-base font-semibold">Promedio por ave: {promedioLb == null ? "—" : `${promedioLb.toFixed(4)} lb · ${Math.round(promedioLb * GRAMOS_POR_LIBRA)} g`}</p>
    <p className="text-sm text-muted-foreground">El lote y este control se guardan juntos.</p>
  </div>;
}
