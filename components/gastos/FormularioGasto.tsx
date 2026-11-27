"use client";

import { useMemo, useState } from "react";
import { Boton, Campo, CampoNumero, Chips } from "@/components/ui";

export function FormularioGasto({ action, loteId, fecha, categorias, idOperacion }: { action: (formData: FormData) => void | Promise<void>; loteId: string; fecha: string; categorias: string[]; idOperacion: string }) {
  const [cantidad, setCantidad] = useState("");
  const [precio, setPrecio] = useState("");
  const [total, setTotal] = useState("");
  const calculado = useMemo(() => Number(cantidad) > 0 && Number(precio) > 0 ? Number(cantidad) * Number(precio) : Number(total) || 0, [cantidad, precio, total]);

  return <form action={action} className="rejilla-formulario">
    <input type="hidden" name="id_lote" value={loteId} />
    <input type="hidden" name="id_operacion" value={idOperacion} />
    <Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={fecha} required /></Campo>
    <Chips etiqueta="Categoría" name="categoria" opciones={categorias} />
    <Campo etiqueta="Producto o descripción"><input name="descripcion" maxLength={160} required /></Campo>
    <CampoNumero etiqueta="Cantidad (opcional)" unidad="unidad" name="cantidad" type="number" inputMode="decimal" min="0" step="any" value={cantidad} onChange={(event) => setCantidad(event.target.value)} />
    <CampoNumero etiqueta="Precio unitario (opcional)" unidad="USD" name="precio_unitario" type="number" inputMode="decimal" min="0" step="0.01" value={precio} onChange={(event) => setPrecio(event.target.value)} />
    <CampoNumero etiqueta="Total (si no usas cantidad)" unidad="USD" name="monto" type="number" inputMode="decimal" min="0" step="0.01" value={total} onChange={(event) => setTotal(event.target.value)} />
    <Campo etiqueta="Unidad"><input name="unidad" placeholder="lb, saco, servicio…" maxLength={30} /></Campo>
    <Campo etiqueta="Proveedor"><input name="proveedor" maxLength={120} /></Campo>
    <Campo etiqueta="N.º de factura"><input name="num_factura" maxLength={100} /></Campo>
    <Campo etiqueta="Estado"><select name="estado" defaultValue="Pagado"><option>Pagado</option><option>Pendiente</option></select></Campo>
    <Campo etiqueta="Observación"><input name="obs" maxLength={500} /></Campo>
    <p className="campo-completo" aria-live="polite">Total del gasto: <strong className="tabular-nums">${calculado.toFixed(2)}</strong></p>
    <Boton type="submit">Registrar gasto</Boton>
  </form>;
}
