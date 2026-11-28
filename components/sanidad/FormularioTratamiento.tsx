"use client";

import { useMemo, useState } from "react";
import { Boton, Campo, CampoNumero } from "@/components/ui";
import { fechaFinRetiro } from "@/lib/sanidad";

export function FormularioTratamiento({ action, loteId, fecha, admin, idOperacion }: { action: (formData: FormData) => void | Promise<void>; loteId: string; fecha: string; admin: boolean; idOperacion: string }) {
  const [inicio, setInicio] = useState(fecha);
  const [dias, setDias] = useState("0");
  const fin = useMemo(() => fechaFinRetiro(inicio, Number(dias) || 0), [inicio, dias]);
  return <form action={action} className="rejilla-formulario">
    <input type="hidden" name="id_lote" value={loteId} /><input type="hidden" name="id_operacion" value={idOperacion} />
    <Campo etiqueta="Fecha"><input name="fecha" type="date" value={inicio} onChange={(event) => setInicio(event.target.value)} required /></Campo>
    <Campo etiqueta="Tipo"><select name="tipo" defaultValue="Tratamiento">{["Tratamiento", "Vacuna", "Vitamina", "Medicina", "Desinfección", "Otro"].map((tipo) => <option key={tipo}>{tipo}</option>)}</select></Campo>
    <Campo etiqueta="Producto"><input name="producto" maxLength={120} required /></Campo>
    <CampoNumero etiqueta="Dosis" unidad="cantidad" name="dosis" type="number" inputMode="decimal" min="0" step="any" />
    <Campo etiqueta="Unidad de dosis"><input name="unidad" placeholder="ml, g, dosis…" maxLength={40} /></Campo>
    <Campo etiqueta="Vía"><select name="via" defaultValue="Agua">{["Agua", "Alimento", "Ocular", "Inyectable", "Aspersión", "Otra"].map((via) => <option key={via}>{via}</option>)}</select></Campo>
    <CampoNumero etiqueta="Duración" unidad="días" name="duracion_dias" type="number" inputMode="numeric" min="0" step="1" />
    <Campo etiqueta="Hora"><input name="hora" type="time" /></Campo>
    <CampoNumero etiqueta="Días de retiro" unidad="días" name="dias_retiro" type="number" inputMode="numeric" min="0" step="1" value={dias} onChange={(event) => setDias(event.target.value)} required />
    {admin && <CampoNumero etiqueta="Monto" unidad="USD" name="monto_usd" type="number" inputMode="decimal" min="0" step="0.01" />}
    <Campo etiqueta="N.º de factura"><input name="num_factura" maxLength={100} /></Campo>
    <Campo etiqueta="Observación"><input name="obs" maxLength={500} /></Campo>
    <p className="campo-completo" aria-live="polite">Retiro hasta <strong className="tabular-nums">{new Date(`${fin}T00:00:00`).toLocaleDateString("es-SV")}</strong> (incluye ese día).</p>
    <Boton type="submit">Guardar tratamiento</Boton>
  </form>;
}
