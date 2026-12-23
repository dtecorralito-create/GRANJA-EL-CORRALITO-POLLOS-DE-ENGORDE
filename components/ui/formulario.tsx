"use client";

import type { ReactNode } from "react";
import { Boton } from "@/components/ui";

// Botones de elección. El valor viaja en un campo oculto: así lo que se ve es siempre lo que se envía,
// también después de que React limpia el formulario al guardar.
export function SelectorBotones<T extends string>({ etiqueta, name, opciones, valor, onCambio, disabled }: {
  etiqueta: string;
  name?: string;
  opciones: readonly { valor: T; texto: string }[];
  valor: T;
  onCambio: (valor: T) => void;
  disabled?: boolean;
}) {
  return <div className="selector-botones" role="group" aria-label={etiqueta}>
    <span className="selector-etiqueta" aria-hidden="true">{etiqueta}</span>
    {name && <input type="hidden" name={name} value={valor} />}
    <div>{opciones.map((o) => <button key={o.valor} type="button" aria-pressed={o.valor === valor} disabled={disabled} onClick={() => onCambio(o.valor)}>{o.texto}</button>)}</div>
  </div>;
}

export const UNIDADES_PESO = [{ valor: "lb", texto: "Libras (lb)" }, { valor: "g", texto: "Gramos (g)" }] as const;

// Barra fija abajo: el total siempre a la vista y el botón de guardar al alcance del pulgar.
export function PieFormulario({ titulo, total, detalle, boton, disabled }: { titulo: string; total: ReactNode; detalle?: ReactNode; boton: string; disabled?: boolean }) {
  return <div className="pie-formulario">
    <div aria-live="polite"><span>{titulo}</span><strong>{total}</strong>{detalle && <small>{detalle}</small>}</div>
    <Boton type="submit" disabled={disabled}>{boton}</Boton>
  </div>;
}
