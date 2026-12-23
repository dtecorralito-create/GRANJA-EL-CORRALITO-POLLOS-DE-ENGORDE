"use client";

import { useState } from "react";
import { guardarCurva, restaurarCurva } from "@/app/referencia/actions";
import type { FilaCurvaDalim } from "@/lib/dalim-calculos";

export function EditorReferencia({ geneticaInicial, geneticas, filas }: { geneticaInicial: string; geneticas: string[]; filas: FilaCurvaDalim[] }) {
  const [genetica, setGenetica] = useState(geneticaInicial);
  const [filasEditables, setFilasEditables] = useState(filas);
  const actuales = filasEditables.filter((fila) => fila.genetica === genetica);
  const cambiar = (indice: number, campo: keyof FilaCurvaDalim, valor: string) => setFilasEditables((actual) => actual.map((fila, i) => i === indice ? { ...fila, [campo]: valor === "" ? null : Number(valor) } : fila));
  const guardar = async (formData: FormData) => {
    formData.set("genetica", genetica);
    formData.set("filas", JSON.stringify(actuales));
    if (window.confirm(`¿Guardar ${actuales.length} filas de la curva ${genetica}?`)) await guardarCurva(formData);
  };
  return <div className="space-y-4">
    <label className="grid max-w-sm gap-1 font-medium">Genética<select className="min-h-12 rounded-md border px-3 text-base" value={genetica} onChange={(evento) => { const elegida = evento.target.value; if (!filasEditables.some((fila) => fila.genetica === elegida)) { const estandar = filasEditables.filter((fila) => fila.genetica === "ESTANDAR"); setFilasEditables((actual) => [...actual, ...estandar.map((fila) => ({ ...fila, genetica: elegida }))]); } setGenetica(elegida); }}>
      {geneticas.map((opcion) => <option key={opcion} value={opcion}>{opcion}</option>)}
    </select></label>
    <form action={guardar} className="space-y-4">
      <input type="hidden" name="genetica" value={genetica} />
      <p className="text-sm text-gray-600 md:hidden">Desliza la tabla hacia los lados para ver todas las columnas.</p><div className="overflow-x-auto rounded-lg border"><table className="tabla-fija w-full min-w-[700px] text-left"><thead><tr><th>Edad (días)</th><th>Peso (lb/ave)</th><th>Consumo diario (g/ave)</th><th>Acumulado (lb/ave)</th><th>Acción</th></tr></thead><tbody>
        {actuales.map((fila) => { const indice = filasEditables.indexOf(fila); return <tr key={`${fila.genetica}-${fila.edad_dias}`}><td><input aria-label="Edad en días" className="w-24 rounded border p-2 text-base tabular-nums" inputMode="numeric" type="number" min="0" value={fila.edad_dias} onChange={(evento) => cambiar(indice, "edad_dias", evento.target.value)} /></td><td><input aria-label="Peso en libras" className="w-28 rounded border p-2 text-base tabular-nums" inputMode="decimal" type="number" min="0" step="any" value={fila.peso_lb ?? ""} onChange={(evento) => cambiar(indice, "peso_lb", evento.target.value)} /></td><td><input aria-label="Consumo diario en gramos por ave" className="w-32 rounded border p-2 text-base tabular-nums" inputMode="decimal" type="number" min="0" step="any" value={fila.consumo_dia_lb == null ? "" : (fila.consumo_dia_lb * 453.59237).toFixed(1)} onChange={(evento) => cambiar(indice, "consumo_dia_lb", evento.target.value === "" ? "" : String(Number(evento.target.value) / 453.59237))} /></td><td><input aria-label="Consumo acumulado en libras" className="w-28 rounded border p-2 text-base tabular-nums" inputMode="decimal" type="number" min="0" step="any" value={fila.consumo_acum_lb ?? ""} onChange={(evento) => cambiar(indice, "consumo_acum_lb", evento.target.value)} /></td><td><button type="button" className="boton boton-secundario" onClick={() => setFilasEditables((actual) => actual.filter((_, i) => i !== indice))}>Borrar</button></td></tr>; })}
      </tbody></table></div>
      <div className="flex flex-wrap gap-3"><button type="button" className="boton boton-secundario min-h-12" onClick={() => setFilasEditables((actual) => [...actual, { genetica, edad_dias: Math.max(-1, ...actuales.map((fila) => fila.edad_dias)) + 1, peso_lb: 0, consumo_dia_lb: 0, consumo_acum_lb: 0 }])}>Agregar fila</button><button className="boton boton-primario min-h-12" type="submit">Guardar curva</button></div>
    </form>
    <form action={restaurarCurva} onSubmit={(evento) => { if (!window.confirm(`¿Restaurar la curva semilla de ${genetica}? Se reemplazará la actual.`)) evento.preventDefault(); }}><input type="hidden" name="genetica" value={genetica} /><button className="boton boton-secundario min-h-12" type="submit">Restaurar curva de la app actual</button></form>
  </div>;
}
