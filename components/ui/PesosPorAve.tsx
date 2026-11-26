"use client";
import { useState } from "react";
import { CampoNumero } from "./index";

export function PesosPorAve({ name = "pesos", unidad = "lb", nombreCantidad = "cantidad" }: { name?: string; unidad?: "lb" | "g"; nombreCantidad?: string }) {
  const [cantidad, setCantidad] = useState(1);
  return <div className="campo-completo">
    <CampoNumero etiqueta="Cantidad de aves" unidad="aves" name={nombreCantidad} type="number" min="1" step="1" value={cantidad} onChange={(e) => setCantidad(Math.max(1, Number(e.target.value) || 1))} />
    {Array.from({ length: cantidad }, (_, i) => <CampoNumero key={i} etiqueta={`Peso del ave ${i + 1}`} unidad={unidad} name={name} type="number" min="0.001" max={unidad === "lb" ? "29.999" : "13590"} step="any" />)}
    <small>Ingresa un peso mayor que 0 y menor que 30 lb para cada ave.</small>
  </div>;
}
