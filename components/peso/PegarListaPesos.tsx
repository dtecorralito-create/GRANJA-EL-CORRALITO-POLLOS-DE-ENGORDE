"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { analizarPesos, leerListaPesos, type UnidadLista } from "@/lib/analisis-pesos";
import { guardarControlPeso } from "@/app/lotes/[id]/control/pesos/actions";
import { agregarPesajesLista } from "@/app/lotes/[id]/control/preventa/actions";
import { PanelAnalisisPesos } from "@/components/peso/PanelAnalisisPesos";

type Props = {
  modo: "semanal" | "preventa";
  idLote: string;
  avesVivas: number;
  pesoReferencia?: number;
  fechaHoy?: string;
  idControl?: string;
  activo: boolean;
};

// Pegar la lista de pesos tal como llega ("1. 5.67", "2. 6.89"...), analizarla y guardarla.
export function PegarListaPesos({ modo, idLote, avesVivas, pesoReferencia, fechaHoy, idControl, activo }: Props) {
  const [texto, setTexto] = useState("");
  const [unidad, setUnidad] = useState<UnidadLista>("auto");
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [idOperacion, setIdOperacion] = useState(() => crypto.randomUUID());
  const [ocupado, iniciar] = useTransition();
  const router = useRouter();
  const lista = useMemo(() => leerListaPesos(texto, unidad), [texto, unidad]);
  const analisis = useMemo(() => analizarPesos(lista.pesosLb, { avesVivas, pesoReferencia }), [lista.pesosLb, avesVivas, pesoReferencia]);
  const desviacionGrande = !!analisis?.vsCurva && Math.abs(analisis.vsCurva.diferenciaPct) > 50;

  function guardarPreventa() {
    setError(""); setMensaje("");
    const fd = new FormData();
    fd.set("id_lote", idLote);
    fd.set("lista_pesos", JSON.stringify(lista.pesosLb));
    fd.set("id_operacion", idOperacion);
    iniciar(async () => {
      const r = await agregarPesajesLista(fd);
      if (!r.ok) { setError(r.error ?? "No se pudo guardar."); return; }
      setMensaje(r.repetido ? "Esa lista ya estaba guardada." : `Se agregaron ${r.agregadas} aves al pesaje preventa.`);
      setTexto(""); setIdOperacion(crypto.randomUUID());
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <label className="grid gap-1 font-medium text-gray-900">Pega aquí la lista de pesos
        <textarea value={texto} onChange={(e) => { setTexto(e.target.value); setMensaje(""); }} rows={8} placeholder={"1. 5.67\n2. 6.89\n3. 6.90\n…"} className="w-full rounded-xl border border-gray-300 bg-card p-3 font-mono text-base tabular-nums" />
      </label>
      <div className="flex flex-wrap items-center gap-3 text-sm text-gray-800">
        <label className="flex items-center gap-2">Unidad
          <select value={unidad} onChange={(e) => setUnidad(e.target.value as UnidadLista)} className="min-h-10 rounded-lg border border-gray-300 bg-card px-2">
            <option value="auto">Detectar sola</option><option value="lb">Libras</option><option value="g">Gramos</option>
          </select>
        </label>
        {texto.trim() && <span>Leí <strong>{lista.pesosLb.length}</strong> pesos en <strong>{lista.unidad === "g" ? "gramos" : "libras"}</strong>{lista.ignoradas.length ? ` · ${lista.ignoradas.length} línea(s) ignoradas` : ""}.</span>}
      </div>
      {lista.ignoradas.length > 0 && <p className="text-xs text-gray-600">Ignoradas (no parecen pesos): {lista.ignoradas.slice(0, 5).join(" · ")}{lista.ignoradas.length > 5 ? "…" : ""}</p>}

      {analisis && <PanelAnalisisPesos a={analisis} />}

      {analisis && activo && modo === "semanal" && (
        <form action={guardarControlPeso} className="grid gap-3 rounded-xl border border-gray-200 bg-gray-50 p-3 sm:grid-cols-2">
          <input type="hidden" name="id_lote" value={idLote} />
          <input type="hidden" name="id_control" value={idControl} />
          <input type="hidden" name="lista_pesos" value={JSON.stringify(lista.pesosLb)} />
          <input type="hidden" name="aves_muestra" value={analisis.n} />
          <input type="hidden" name="peso_total" value={analisis.total} />
          <input type="hidden" name="unidad" value="lb" />
          <label className="grid gap-1 text-sm font-medium text-gray-900">Fecha del pesaje<input type="date" name="fecha" defaultValue={fechaHoy} max={fechaHoy} required className="min-h-12 rounded-xl border border-gray-300 bg-card px-3" /></label>
          <label className="grid gap-1 text-sm font-medium text-gray-900">Observación (opcional)<input name="obs" className="min-h-12 rounded-xl border border-gray-300 bg-card px-3" /></label>
          {desviacionGrande && <label className="flex items-center gap-2 text-sm text-red-800 sm:col-span-2"><input type="checkbox" name="confirmado" value="si" required /> El promedio se aleja más de 50 % de la curva; confirmo que los pesos están bien.</label>}
          <button type="submit" className="min-h-12 rounded-full bg-primary px-5 font-semibold text-primary-foreground sm:col-span-2">Guardar como peso semanal ({analisis.n} aves · {analisis.promedio.toFixed(2)} lb · uniformidad {analisis.uniformidad.toFixed(1)} %)</button>
        </form>
      )}
      {analisis && activo && modo === "preventa" && (
        <button type="button" onClick={guardarPreventa} disabled={ocupado} className="min-h-12 w-full rounded-full bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-60 sm:w-auto">{ocupado ? "Guardando…" : `Agregar estas ${analisis.n} aves al pesaje preventa`}</button>
      )}
      {mensaje && <p role="status" className="text-sm font-semibold text-emerald-800">{mensaje}</p>}
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
    </div>
  );
}
