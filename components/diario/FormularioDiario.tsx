"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { Aviso, Boton, Campo, CampoNumero, Chips, Tarjeta } from "@/components/ui";
import { guardarDiario, type EstadoDiario } from "@/app/lotes/[id]/control/diario/actions";

const inicial: EstadoDiario = {};
const tipos = ["Preiniciador", "Iniciador", "Crecimiento", "Engorde", "Finalizador"] as const;

export function FormularioDiario({ idLote, hoy, idRegistro, activo }: { idLote: string; hoy: string; idRegistro: string; activo: boolean }) {
  const [estado, accion, pendiente] = useActionState(guardarDiario, inicial);
  const idRegistroRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (estado.exito && idRegistroRef.current) idRegistroRef.current.value = crypto.randomUUID();
  }, [estado.exito]);
  return <Tarjeta>
    <p>Anota el alimento consumido hoy. También puedes guardar una observación sin consumo.</p>
    {!activo && <Aviso>Este lote está cerrado. No se pueden agregar registros diarios.</Aviso>}
    {estado.error && <Aviso>{estado.error}</Aviso>}
    {estado.exito && <Aviso tipo="exito">{estado.exito}</Aviso>}
    <form action={accion} className="rejilla-formulario">
      <input type="hidden" name="id_lote" value={idLote} />
      <input ref={idRegistroRef} type="hidden" name="id_registro" defaultValue={idRegistro} />
      <Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={hoy} max={hoy} required disabled={!activo} /></Campo>
      <CampoNumero etiqueta="Consumo de alimento" unidad="lb o g" name="consumo" type="number" min="0" step="any" disabled={!activo} />
      <div className="campo-completo"><Chips etiqueta="Unidad del consumo" name="unidad" opciones={["lb", "g"]} /></div>
      <div className="campo-completo"><Chips etiqueta="Tipo de alimento" name="tipo_alimento" opciones={tipos} /></div>
      <CampoNumero etiqueta="Agua" unidad="L" name="agua" type="number" min="0" step="any" disabled={!activo} />
      <CampoNumero etiqueta="Temperatura mínima" unidad="°C" name="temp_min" type="number" min="0" max="50" step="any" disabled={!activo} />
      <CampoNumero etiqueta="Temperatura máxima" unidad="°C" name="temp_max" type="number" min="0" max="50" step="any" disabled={!activo} />
      <div className="campo-completo"><Campo etiqueta="Observación"><textarea name="obs" disabled={!activo} /></Campo></div>
      <div className="campo-completo"><Boton type="submit" disabled={!activo || pendiente}>{pendiente ? "Guardando…" : "Guardar registro"}</Boton></div>
    </form>
    <div className="acciones"><Link className="boton boton-secundario" href={`/lotes/${encodeURIComponent(idLote)}/control/mortalidad`}>Registrar bajas</Link><Link className="boton boton-secundario" href={`/lotes/${encodeURIComponent(idLote)}/control/pesos`}>Pesar</Link></div>
  </Tarjeta>;
}
