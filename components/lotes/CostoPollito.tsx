"use client";

import { useEffect, useMemo, useState } from "react";
import { CampoNumero } from "@/components/ui";
import { costoPollitoPorAve } from "@/lib/lotes";

export function CostoPollito({ avesIniciales, valor = 0 }: { avesIniciales: number; valor?: number }) {
  const [costo, setCosto] = useState(String(valor));
  const [aves, setAves] = useState(avesIniciales);
  useEffect(() => {
    const entrada = document.querySelector<HTMLInputElement>('input[name="aves_iniciales"]');
    if (!entrada) return;
    const actualizar = () => setAves(Number(entrada.value) || 0);
    entrada.addEventListener("input", actualizar);
    return () => entrada.removeEventListener("input", actualizar);
  }, []);
  const porAve = useMemo(() => costoPollitoPorAve(Number(costo) || 0, aves), [costo, aves]);
  return <div className="campo-completo space-y-2"><CampoNumero etiqueta="Costo total de pollitos" unidad="USD" name="costo_pollito_total" type="number" min="0" step="0.01" value={costo} onChange={(e) => setCosto(e.target.value)} /><p aria-live="polite" className="tabular-nums">Costo por pollito: ${Number.isFinite(porAve) ? porAve.toFixed(2) : "0.00"}</p></div>;
}
