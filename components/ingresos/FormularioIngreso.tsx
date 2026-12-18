"use client";

import { useState } from "react";
import { Button } from "@/components/ui/shadcn/button";
import { Input } from "@/components/ui/shadcn/input";
import { Label } from "@/components/ui/shadcn/label";

export function FormularioIngreso({ action, loteId, fecha, idOperacion }: { action: (datos: FormData) => void; loteId: string; fecha: string; idOperacion: string }) {
  const [cantidad, setCantidad] = useState("");
  const [precio, setPrecio] = useState("");
  const [monto, setMonto] = useState("");
  const totalCalculado = Math.round((Number(cantidad) * Number(precio) + Number.EPSILON) * 100) / 100;
  const total = Number(monto) > 0 ? Number(monto) : totalCalculado;
  return <form action={action} className="mt-4 grid gap-4 sm:grid-cols-2">
    <input type="hidden" name="id_lote" value={loteId} /><input type="hidden" name="id_operacion" value={idOperacion} />
    <div className="grid gap-2"><Label htmlFor="tipo">Tipo de ingreso</Label><select id="tipo" name="tipo" className="h-11 rounded-md border bg-white px-3 text-base" required defaultValue="Menudencia"><option>Menudencia</option><option>Gallinaza</option><option>Envío</option><option>Otros</option></select></div>
    <div className="grid gap-2"><Label htmlFor="fecha">Fecha</Label><Input id="fecha" name="fecha" type="date" defaultValue={fecha} required /></div>
    <div className="grid gap-2"><Label htmlFor="descripcion">Detalle</Label><Input id="descripcion" name="descripcion" maxLength={200} /></div>
    <div className="grid gap-2"><Label htmlFor="cliente">Cliente</Label><Input id="cliente" name="cliente" maxLength={160} /></div>
    <div className="grid gap-2"><Label htmlFor="cantidad">Cantidad</Label><Input id="cantidad" name="cantidad" type="number" inputMode="decimal" min="0" step="any" value={cantidad} onChange={(evento) => setCantidad(evento.target.value)} /></div>
    <div className="grid gap-2"><Label htmlFor="unidad">Unidad</Label><select id="unidad" name="unidad" className="h-11 rounded-md border bg-white px-3 text-base" defaultValue="lb"><option>lb</option><option>kg</option><option>g</option><option>unidad</option><option>saco</option></select></div>
    <div className="grid gap-2"><Label htmlFor="precio_unit">Precio por unidad ($)</Label><Input id="precio_unit" name="precio_unit" type="number" inputMode="decimal" min="0" step="0.01" value={precio} onChange={(evento) => setPrecio(evento.target.value)} /></div>
    <div className="grid gap-2"><Label htmlFor="monto">Total manual ($), opcional</Label><Input id="monto" name="monto" type="number" inputMode="decimal" min="0" step="0.01" value={monto} onChange={(evento) => setMonto(evento.target.value)} /></div>
    <div className="sm:col-span-2 rounded-lg border bg-white/70 p-3"><span>Total del ingreso: </span><strong className="tabular-nums">${total.toFixed(2)}</strong></div>
    <div className="grid gap-2"><Label htmlFor="forma_pago">Forma de pago</Label><select id="forma_pago" name="forma_pago" className="h-11 rounded-md border bg-white px-3 text-base" defaultValue="Efectivo"><option>Efectivo</option><option>Transferencia</option><option>Crédito</option><option>Otro</option></select></div>
    <div className="grid gap-2"><Label htmlFor="pagado">Estado</Label><select id="pagado" name="pagado" className="h-11 rounded-md border bg-white px-3 text-base" defaultValue="true"><option value="true">Pagado</option><option value="false">Por cobrar</option></select></div>
    <div className="grid gap-2"><Label htmlFor="num_factura">N.º de factura</Label><Input id="num_factura" name="num_factura" maxLength={80} /></div>
    <div className="grid gap-2"><Label htmlFor="obs">Nota</Label><Input id="obs" name="obs" maxLength={500} /></div>
    <Button className="min-h-12 text-base sm:col-span-2">Guardar ingreso</Button>
  </form>;
}
