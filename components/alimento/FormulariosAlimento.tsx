"use client";

import { useMemo, useState } from "react";
import { Acordeon } from "@/components/ui/Acordeon";
import { Boton, Campo, CampoNumero, Chips, Tarjeta } from "@/components/ui";
import { calcularCompra } from "@/lib/compras-alimento";
import { planAlimento, TIPOS_ALIMENTO } from "@/lib/alimento";
import { registrarCompra, registrarEntrega } from "@/app/lotes/[id]/alimento/actions";

export function FormularioCompra({ idLote, fecha, lbPorBulto, idOperacion }: { idLote: string; fecha: string; lbPorBulto: number; idOperacion: string }) {
  const [cantidad, setCantidad] = useState("");
  const [unidad, setUnidad] = useState<"lb" | "bulto">("bulto");
  const [costo, setCosto] = useState("");
  const [librasBulto, setLibrasBulto] = useState(String(lbPorBulto));
  const compra = useMemo(() => calcularCompra(Number(cantidad) || 0, unidad, Number(costo) || 0, Number(librasBulto) || 0), [cantidad, unidad, costo, librasBulto]);
  return <Acordeon titulo="Registrar compra" detalle="Alimento que entra a bodega"><form action={registrarCompra} className="rejilla-formulario">
    <input type="hidden" name="id_lote" value={idLote} /><input type="hidden" name="id_operacion" value={idOperacion} />
    <Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={fecha} required /></Campo>
    <Chips etiqueta="Tipo de alimento" name="tipo_alimento" opciones={TIPOS_ALIMENTO} />
    <CampoNumero etiqueta="Cantidad" unidad={unidad === "bulto" ? "bultos" : "lb"} name="cantidad" type="number" inputMode="decimal" min="0.01" step="0.01" value={cantidad} onChange={(e) => setCantidad(e.target.value)} required />
    <Campo etiqueta="Unidad"><select name="unidad" value={unidad} onChange={(e) => setUnidad(e.target.value as "lb" | "bulto")}><option value="bulto">Bultos</option><option value="lb">Libras</option></select></Campo>
    <CampoNumero etiqueta="Libras por bulto" unidad="lb" name="lb_por_bulto" type="number" inputMode="decimal" min="1" step="1" value={librasBulto} onChange={(e) => setLibrasBulto(e.target.value)} />
    <CampoNumero etiqueta="Costo total de compra" unidad="$" name="costo_total" type="number" inputMode="decimal" min="0.01" step="0.01" value={costo} onChange={(e) => setCosto(e.target.value)} required />
    <Campo etiqueta="Proveedor (opcional)"><input name="proveedor" maxLength={120} /></Campo>
    <p aria-live="polite">Entran <strong>{compra.cantidadLb.toFixed(2)} lb</strong> · {compra.costoLb === null ? "$0.00" : `$${compra.costoLb.toFixed(4)}`} por lb</p>
    <Boton type="submit">Registrar compra</Boton>
  </form></Acordeon>;
}

export function FormularioEntrega({ idLote, fecha, stock, idOperacion, lbPorBulto }: { idLote: string; fecha: string; stock: Record<string, number>; idOperacion: string; lbPorBulto: number }) {
  const [tipo, setTipo] = useState<string>(TIPOS_ALIMENTO[0]);
  const [cantidad, setCantidad] = useState("");
  const [unidad, setUnidad] = useState<"lb" | "bulto">("lb");
  const saldo = stock[tipo] ?? 0;
  const restante = saldo - (Number(cantidad) || 0) * (unidad === "bulto" ? lbPorBulto : 1);
  return <Acordeon titulo="Entregar al lote" detalle="Alimento que sale de bodega para este lote"><form action={registrarEntrega} className="rejilla-formulario">
    <input type="hidden" name="id_lote" value={idLote} /><input type="hidden" name="id_operacion" value={idOperacion} /><input type="hidden" name="lb_por_bulto" value={lbPorBulto} />
    <Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={fecha} required /></Campo>
    <Campo etiqueta="Tipo de alimento"><select name="tipo_alimento" value={tipo} onChange={(e) => setTipo(e.target.value)}>{TIPOS_ALIMENTO.map((t) => <option key={t}>{t}</option>)}</select></Campo>
    <CampoNumero etiqueta="Cantidad" unidad={unidad === "bulto" ? "bultos" : "lb"} name="cantidad" type="number" inputMode="decimal" min="0.01" step="0.01" value={cantidad} onChange={(e) => setCantidad(e.target.value)} required />
    <Campo etiqueta="Unidad"><select name="unidad" value={unidad} onChange={(e) => setUnidad(e.target.value as "lb" | "bulto")}><option value="lb">Libras</option><option value="bulto">Bultos de {lbPorBulto} lb</option></select></Campo>
    <p aria-live="polite">Quedarán en bodega: <strong>{restante.toFixed(2)} lb ({(restante / lbPorBulto).toFixed(2)} bultos)</strong></p>
    <p>El costo lo asigna el sistema. No se solicita al entregar.</p><Boton type="submit">Entregar al lote</Boton>
  </form></Acordeon>;
}

export function TarjetaRecomendacion({ gramosPorAve, aves, bultoLb = 100 }: { gramosPorAve: number; aves: number; bultoLb?: number }) {
  const plan = planAlimento(gramosPorAve, aves, bultoLb);
  return <Tarjeta><h2>Cuánto darles hoy</h2><p>{gramosPorAve.toFixed(1)} g por ave</p><p><strong>{plan.totalLb.toFixed(2)} lb</strong> ({(plan.totalLb * 453.59237).toFixed(0)} g) · {plan.bultos.toFixed(2)} bultos</p></Tarjeta>;
}
