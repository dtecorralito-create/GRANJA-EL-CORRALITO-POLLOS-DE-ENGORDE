"use client";

import { useMemo, useState } from "react";
import { Campo } from "@/components/ui";
import { PieFormulario, SelectorBotones, UNIDADES_PESO } from "@/components/ui/formulario";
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
  return <div>
    <form action={registrarBajas} className={`${estilos.formulario} formulario-grande`}>
      <input type="hidden" name="id_lote" value={idLote} /><IdOperacion valor={idOperacion} />
      <Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={hoy} max={hoy} required /></Campo>
      <Campo etiqueta="Cantidad de aves"><span className={estilos.unidad}><input name="cantidad" type="number" inputMode="numeric" min="1" max={vivas} value={cantidadTexto} onChange={(e) => setCantidadTexto(e.target.value)} required /><span>aves</span></span></Campo>
      <fieldset className={estilos.motivos}><legend>Motivo</legend><div>{motivos.map((motivo, i) => <label key={motivo}><input type="radio" name="motivo" value={motivo} defaultChecked={i === 0} /><span>{motivo}</span></label>)}</div></fieldset>
      <fieldset className={estilos.pesos}><legend>Peso individual (opcional)</legend><p>Completa todos los pesos o déjalos vacíos.</p>
        <SelectorBotones etiqueta="Unidad del peso" name="unidad" opciones={UNIDADES_PESO} valor={unidad} onCambio={setUnidad} />
        {pesos.map((i) => <Campo key={i} etiqueta={`Peso del ave ${i + 1}`}><span className={estilos.unidad}><input name={`peso_${i}`} type="number" inputMode="decimal" min="0" step="any" placeholder="Opcional" /><span>{unidad}</span></span></Campo>)}
      </fieldset>
      <Campo etiqueta="Observación (opcional)"><textarea name="obs" rows={3} /></Campo>
      <PieFormulario titulo="Quedarán" total={`${Math.max(0, vivas - cantidad)} ${vivas - cantidad === 1 ? "ave viva" : "aves vivas"}`} detalle={`${porcentaje.toFixed(2)}% de las aves vivas actuales`} boton="Registrar bajas" disabled={cantidad < 1 || cantidad > vivas} />
    </form>
  </div>;
}
