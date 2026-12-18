"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Aviso, Boton, Campo, CampoNumero, Chips, Tarjeta } from "@/components/ui";
import { IdOperacion } from "@/components/ui/IdOperacion";
import { calcularMerma } from "@/lib/merma";
import { analizarPesos, leerListaPesos, type UnidadLista } from "@/lib/analisis-pesos";
import { GRAMOS_POR_LIBRA } from "@/lib/ventas";
import { calcularCobro, MODOS_COBRO, type ModoCobro } from "@/lib/venta-cobro";

type Props = { action: (data: FormData) => void | Promise<void>; loteId: string; admin: boolean; fecha: string; idOperacion: string; precioInicial?: number; promedioPreventa: number | null };
const moneda = (valor: number) => new Intl.NumberFormat("es-SV", { style: "currency", currency: "USD" }).format(valor);

export function FormularioVenta({ action, loteId, admin, fecha, idOperacion, precioInicial, promedioPreventa }: Props) {
  const [tipo, setTipo] = useState<"Vivo" | "Procesado">("Vivo");
  const [aves, setAves] = useState("1");
  const [conPreventa, setConPreventa] = useState(false);
  const [textoPreventa, setTextoPreventa] = useState("");
  const [unidadPreventa, setUnidadPreventa] = useState<UnidadLista>("auto");
  const [peso, setPeso] = useState("");
  const [pesos, setPesos] = useState<string[]>([""]);
  const [modoPeso, setModoPeso] = useState<"total" | "aves">("total");
  const [unidad, setUnidad] = useState<"lb" | "g">("lb");
  const [precio, setPrecio] = useState(admin ? String(precioInicial ?? 0) : "");
  const [modoCobro, setModoCobro] = useState<ModoCobro>("libra");
  const [importe, setImporte] = useState("");
  const [precioPollo, setPrecioPollo] = useState("");
  const pesosLb = pesos.slice(0, Math.max(0, Math.min(Number(aves) || 0, 200))).map(Number).map((valor) => valor / (unidad === "g" ? GRAMOS_POR_LIBRA : 1));
  const pesoLb = modoPeso === "aves" ? pesosLb.reduce((suma, valor) => suma + valor, 0) : Number(peso) / (unidad === "g" ? GRAMOS_POR_LIBRA : 1);
  const cobro = calcularCobro(modoCobro, { libras: pesoLb, aves: Number(aves) || 0, precioLb: Number(precio) || 0, importe: Number(importe) || 0, precioPollo: Number(precioPollo) || 0 });
  const precioNum = cobro.precioLb;
  // Pesaje preventa escrito en esta misma venta: si hay lista, la merma se calcula con ella.
  const listaPreventa = useMemo(() => (conPreventa ? leerListaPesos(textoPreventa, unidadPreventa) : null), [conPreventa, textoPreventa, unidadPreventa]);
  const analisisPreventa = useMemo(() => (listaPreventa?.pesosLb.length ? analizarPesos(listaPreventa.pesosLb) : null), [listaPreventa]);
  const promedioVivo = analisisPreventa ? analisisPreventa.promedio : promedioPreventa;
  const pesoVivo = (promedioVivo ?? 0) * Number(aves);
  const conMerma = tipo === "Procesado" && promedioVivo !== null;
  const merma = useMemo(() => calcularMerma(pesoVivo, pesoLb, precioNum, conMerma), [pesoVivo, pesoLb, precioNum, conMerma]);
  const total = cobro.total;
  const semaforo = merma.semaforo === "verde" ? "Bien" : merma.semaforo === "rojo" ? "Mal" : "Atención";
  return <Tarjeta><h2>Nueva venta</h2><form action={action} className="rejilla-formulario venta-formulario">
    <input type="hidden" name="id_lote" value={loteId} /><IdOperacion valor={idOperacion} />
    <fieldset className="grupo-chips campo-completo"><legend>¿Qué vendes?</legend><div className="chips">{(["Vivo", "Procesado"] as const).map((opcion) => <label className="chip-opcion" key={opcion}><input type="radio" name="tipo_producto" value={opcion} checked={tipo === opcion} onChange={() => setTipo(opcion)} /><span>{opcion === "Vivo" ? "🐔 Pollo vivo" : "🔪 Procesado"}</span></label>)}</div></fieldset>
    <Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={fecha} required /></Campo>
    <Campo etiqueta="Cliente (opcional)"><input name="cliente" placeholder="Consumidor final" /></Campo>
    <CampoNumero etiqueta="Aves vendidas" unidad="aves" name="aves" type="number" min="1" step="1" inputMode="numeric" value={aves} onChange={(e) => setAves(e.target.value)} required />
    <fieldset className="grupo-chips"><legend>Cómo registrar el peso</legend><div className="chips">{(["total", "aves"] as const).map((opcion) => <label className="chip-opcion" key={opcion}><input type="radio" checked={modoPeso === opcion} onChange={() => setModoPeso(opcion)} /><span>{opcion === "total" ? "Peso total" : "Peso por ave"}</span></label>)}</div></fieldset>
    {modoPeso === "total" ? <CampoNumero etiqueta="Peso entregado" unidad={unidad} name="peso_total" type="number" min="0.01" step="any" inputMode="decimal" value={peso} onChange={(e) => setPeso(e.target.value)} required /> : <div className="campo-completo rejilla-formulario">{Array.from({ length: Math.max(1, Math.min(Number(aves) || 1, 200)) }, (_, index) => <CampoNumero key={index} etiqueta={`Peso ave ${index + 1}`} unidad={unidad} name="peso_ave" type="number" min="0.01" step="any" inputMode="decimal" value={pesos[index] ?? ""} onChange={(e) => setPesos((actual) => Array.from({ length: Math.max(1, Math.min(Number(aves) || 1, 200)) }, (_, i) => i === index ? e.target.value : actual[i] ?? ""))} required />)}</div>}
    <fieldset className="grupo-chips"><legend>Unidad del peso</legend><div className="chips">{(["lb", "g"] as const).map((opcion) => <label className="chip-opcion" key={opcion}><input type="radio" name="unidad_peso" value={opcion} checked={unidad === opcion} onChange={() => setUnidad(opcion)} /><span>{opcion}</span></label>)}</div></fieldset>
    {admin && <>
      <fieldset className="grupo-chips campo-completo"><legend>Cómo cobras</legend><div className="chips">{MODOS_COBRO.map((m) => <label className="chip-opcion" key={m.valor}><input type="radio" name="modo_cobro" value={m.valor} checked={modoCobro === m.valor} onChange={() => setModoCobro(m.valor)} /><span>{m.texto}</span></label>)}</div></fieldset>
      {modoCobro === "libra" && <CampoNumero etiqueta="Precio por libra" unidad="USD/lb" name="precio" type="number" min="0.01" step="0.01" inputMode="decimal" value={precio} onChange={(e) => setPrecio(e.target.value)} required />}
      {modoCobro === "importe" && <CampoNumero etiqueta="Importe total cobrado" unidad="USD" name="importe_total" type="number" min="0.01" step="0.01" inputMode="decimal" value={importe} onChange={(e) => setImporte(e.target.value)} required />}
      {modoCobro === "pollo" && <CampoNumero etiqueta="Precio por pollo" unidad="USD/ave" name="precio_pollo" type="number" min="0.01" step="0.01" inputMode="decimal" value={precioPollo} onChange={(e) => setPrecioPollo(e.target.value)} required />}
    </>}
    <section className="campo-completo rounded-xl border border-gray-200 bg-gray-50 p-3">
      <label className="flex min-h-12 items-center gap-3 font-semibold text-gray-900"><input className="h-5 w-5" type="checkbox" checked={conPreventa} onChange={(e) => setConPreventa(e.target.checked)} />Registrar pesaje preventa (peso vivo de estas aves)</label>
      {conPreventa && <div className="mt-2 space-y-2">
        <label className="grid gap-1 text-sm font-medium text-gray-900">Pega o escribe el peso vivo de cada ave, uno por línea
          <textarea value={textoPreventa} onChange={(e) => setTextoPreventa(e.target.value)} rows={6} placeholder={"1. 6.85\n2. 7.10\n3. 6.90\n…"} className="w-full rounded-xl border border-gray-300 bg-white p-3 font-mono text-base tabular-nums" />
        </label>
        <label className="flex items-center gap-2 text-sm text-gray-800">Unidad<select value={unidadPreventa} onChange={(e) => setUnidadPreventa(e.target.value as UnidadLista)} className="min-h-10 rounded-lg border border-gray-300 bg-white px-2"><option value="auto">Detectar sola</option><option value="lb">Libras</option><option value="g">Gramos</option></select></label>
        {analisisPreventa && <p className="text-sm tabular-nums text-gray-900"><strong>{analisisPreventa.n}</strong> aves · promedio <strong>{analisisPreventa.promedio.toFixed(2)} lb</strong> · total {analisisPreventa.total.toFixed(2)} lb vivas · uniformidad {analisisPreventa.uniformidad.toFixed(1)} %{tipo === "Vivo" ? " · en pollo vivo no hay merma" : ""}</p>}
        {analisisPreventa && Number(aves) > 0 && analisisPreventa.n !== Number(aves) && <p className="text-sm font-semibold text-amber-800">Pesaste {analisisPreventa.n} aves y vendes {aves}: la merma se calcula con el promedio de las pesadas.</p>}
        {listaPreventa && listaPreventa.ignoradas.length > 0 && <p className="text-xs text-gray-600">Líneas ignoradas: {listaPreventa.ignoradas.slice(0, 3).join(" · ")}</p>}
        <input type="hidden" name="preventa_lista" value={JSON.stringify(listaPreventa?.pesosLb ?? [])} />
      </div>}
    </section>
    <Chips etiqueta="Forma de pago" name="forma_pago" opciones={["Efectivo", "Transferencia", "Crédito"]} />
    <details className="campo-completo"><summary>Más datos</summary><div className="rejilla-formulario">
      <Campo etiqueta="Teléfono (opcional)"><input name="telefono" type="tel" inputMode="tel" /></Campo>
      <Campo etiqueta="Lugar de entrega"><input name="lugar" /></Campo>
      <Campo etiqueta="Observación"><input name="obs" /></Campo>
      <label className="campo-completo flex min-h-12 items-center gap-3"><input className="h-5 w-5" type="checkbox" name="entregado" value="si" defaultChecked /><span><strong>Sí, entregado</strong><small className="block text-slate-600">Marca No si es un encargo pagado o registrado que aún no se entrega; aparecerá en el filtro Por entregar.</small></span></label>
    </div></details>
    {admin && <section className="campo-completo" aria-live="polite"><h3>Total a cobrar</h3><p className="kpi-grande">{moneda(total)}</p><p>{pesoLb.toFixed(2)} lb · {Math.round(pesoLb * GRAMOS_POR_LIBRA)} g</p><p><strong>Precio promedio: {pesoLb > 0 ? `$${cobro.precioLb.toFixed(4)} por lb` : "escribe el peso"}</strong>{modoCobro === "pollo" && Number(aves) > 0 ? ` · ${aves} pollos × $${(Number(precioPollo) || 0).toFixed(2)}` : ""}</p>
      {tipo === "Vivo" ? <Aviso tipo="exito">Pollo vivo: el cliente pesa el mismo pollo vivo, no hay merma.</Aviso> : promedioVivo === null ? <Aviso tipo="exito">Sin pesaje preventa: no se calcula merma.</Aviso> : <div><p>Peso vivo de referencia: {pesoVivo.toFixed(2)} lb · Merma: {Number(merma.mermaLb).toFixed(2)} lb ({Number(merma.mermaG).toFixed(0)} g), {Number(merma.mermaPct).toFixed(1)}% · Rendimiento: {Number(merma.rendimientoPct).toFixed(1)}%</p><p><span className={`semaforo semaforo-${semaforo.toLowerCase()}`}>{semaforo}</span></p></div>}
      {tipo === "Procesado" && promedioVivo === null && !conPreventa && <Link href={`/lotes/${encodeURIComponent(loteId)}/control/preventa`}>Hacer pesaje preventa</Link>}
    </section>}
    <input type="hidden" name="modo_peso" value={modoPeso} />
    <div className="campo-completo venta-formulario-pie"><Boton className="w-full" type="submit">Guardar venta</Boton></div>
  </form></Tarjeta>;
}
