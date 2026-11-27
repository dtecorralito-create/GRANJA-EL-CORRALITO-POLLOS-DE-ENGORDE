"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { agregarPesaje } from "@/app/lotes/[id]/control/preventa/actions";
import { Boton, Campo, Aviso } from "@/components/ui";

export function CapturaPreventa({ idLote, siguiente }: { idLote: string; siguiente: number }) {
  const [unidad, setUnidad] = useState<"lb" | "g">("lb");
  const [idOperacion, setIdOperacion] = useState(() => crypto.randomUUID());
  const [error, setError] = useState("");
  const [ocupado, iniciar] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();

  function enviar(formData: FormData) {
    formData.set("unidad", unidad);
    formData.set("id_lote", idLote);
    formData.set("num_ave", String(siguiente));
    formData.set("id_operacion", idOperacion);
    iniciar(async () => {
      const resultado = await agregarPesaje(formData);
      if (!resultado.ok) {
        setError(resultado.error ?? "GRANJA: No se pudo guardar el pesaje.");
        return;
      }
      setError(resultado.repetido ? "Ya estaba registrado" : "");
      setIdOperacion(crypto.randomUUID());
      const formulario = input.current?.form;
      formulario?.reset();
      input.current?.focus();
      router.refresh();
    });
  }

  return <form action={enviar} className="rejilla-formulario">
    <input type="hidden" name="id_lote" value={idLote} />
    <input type="hidden" name="num_ave" value={siguiente} />
    <Campo etiqueta={`Peso vivo · Ave #${siguiente}`}><span className="campo-unidad"><input ref={input} name="peso" type="number" inputMode="decimal" min="0.01" step="any" required autoFocus /><span>{unidad}</span></span></Campo>
    <label className="campo"><span>Unidad</span><select value={unidad} onChange={(e) => setUnidad(e.target.value as "lb" | "g")}><option value="lb">Libras (lb)</option><option value="g">Gramos (g)</option></select></label>
    <input type="hidden" name="unidad" value={unidad} />
    <input type="hidden" name="id_operacion" value={idOperacion} />
    <div className="campo-completo">{error && <Aviso>{error}</Aviso>}<Boton type="submit" disabled={ocupado}>{ocupado ? "Guardando…" : "Agregar ave"}</Boton></div>
  </form>;
}
