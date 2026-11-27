"use client";

import { useMemo, useState } from "react";
import { Boton, Campo, Tarjeta } from "@/components/ui";
import { IdOperacion } from "@/components/ui/IdOperacion";
import { registrarBajas } from "@/app/lotes/[id]/control/mortalidad/actions";
import estilos from "./FormularioBajas.module.css";

const motivos = ["Problemas respiratorios", "Diarrea / digestivo", "Calor", "Frío", "Amontonamiento / asfixia", "Aplastamiento", "Deshidratación", "Desnutrición", "Problema de patas", "Infarto / ascitis", "Malformación", "Accidente", "Depredador", "Otra causa"] as const;

export function FormularioBajas({ idLote, hoy, vivas, idOperacion }: { idLote: string; hoy: string; vivas: number; idOperacion: string }) {
  const [cantidadTexto, setCantidadTexto] = useState("1");
  const [unidad, setUnidad] = useState<"lb" | "g">("lb");
  const cantidad = Math.max(0, Math.min(vivas, Number.parseInt(cantidadTexto, 10) || 0));
  const pesos = useMemo(() => Array.from({ length: cantidad }, (_, i) => i), [cantidad]);
  const porcentaje = vivas > 0 ? (cantidad / vivas) * 100 : 0;
  return <Tarjeta>
    <h2>Registrar mortalidad</h2>
    <form action={registrarBajas} className={estilos.formulario}>
      <input type="hidden" name="id_lote" value={idLote} /><IdOperacion valor={idOperacion} />
      <Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={hoy} max={hoy} required /></Campo>
      <Campo etiqueta="Cantidad de aves"><span className={estilos.unidad}><input name="cantidad" type="number" inputMode="numeric" min="1" max={vivas} value={cantidadTexto} onChange={(e) => setCantidadTexto(e.target.value)} required /><span>aves</span></span></Campo>
      <fieldset className={estilos.motivos}><legend>Motivo</legend><div>{motivos.map((motivo, i) => <label key={motivo}><input type="radio" name="motivo" value={motivo} defaultChecked={i === 0} /><span>{motivo}</span></label>)}</div></fieldset>
      <fieldset className={estilos.pesos}><legend>Peso individual (opcional)</legend><p>Completa todos los pesos o déjalos vacíos.</p>
        <div className={estilos.unidades}>{(["lb", "g"] as const).map((u) => <label key={u}><input type="radio" name="unidad" value={u} checked={unidad === u} onChange={() => setUnidad(u)} /><span>{u}</span></label>)}</div>
        {pesos.map((i) => <Campo key={i} etiqueta={`Peso del ave ${i + 1}`}><span className={estilos.unidad}><input name={`peso_${i}`} type="number" inputMode="decimal" min="0" step="any" placeholder="Opcional" /><span>{unidad}</span></span></Campo>)}
      </fieldset>
      <Campo etiqueta="Observación (opcional)"><textarea name="obs" rows={3} /></Campo>
      <output className={estilos.resultado} aria-live="polite"><strong>Quedarán {Math.max(0, vivas - cantidad)} aves vivas</strong><span>{porcentaje.toFixed(2)}% de mortalidad de las aves vivas actuales</span></output>
      <Boton type="submit" disabled={cantidad < 1 || cantidad > vivas}>Registrar bajas</Boton>
    </form>
  </Tarjeta>;
}
