"use client";

import { useMemo, useState } from "react";
import { Aviso, Boton, Campo, CampoNumero, Chips, Tarjeta } from "@/components/ui";
import { IdOperacion } from "@/components/ui/IdOperacion";
import { calcularMerma } from "@/lib/merma";
import { leerListaPesos } from "@/lib/analisis-pesos";
import { GRAMOS_POR_LIBRA } from "@/lib/ventas";
import { calcularCobro, MODOS_COBRO, type ModoCobro } from "@/lib/venta-cobro";

// Datos para precargar el formulario al corregir una venta anulada.
export type VentaInicial = { origen: string; tipo: "Vivo" | "Procesado"; fecha: string; cliente: string; aves: number; pesoLb: number; pesosLb: number[]; vivoAveLb: number | null; precioLb: number; importe: number | null; envio: number; formaPago: string; telefono: string; lugar: string; obs: string; entregado: boolean };
type Props = { action: (data: FormData) => void | Promise<void>; loteId: string; admin: boolean; fecha: string; idOperacion: string; precioInicial?: number; promedioPreventa: number | null; inicial?: VentaInicial | null };
type FilaAve = { vivo: string; cliente: string };
const moneda = (valor: number) => new Intl.NumberFormat("es-SV", { style: "currency", currency: "USD" }).format(valor);
const num = (v: string) => { const n = Number(v.replace(",", ".")); return Number.isFinite(n) && n > 0 ? n : 0; };

export function FormularioVenta({ action, loteId, admin, fecha, idOperacion, precioInicial, inicial }: Props) {
  const ini = inicial ?? null;
  const iniPorAve = Boolean(ini && ini.pesosLb.length === ini.aves && ini.aves > 0);
  const [tipo, setTipo] = useState<"Vivo" | "Procesado">(ini?.tipo ?? "Vivo");
  const [unidad, setUnidad] = useState<"lb" | "g">("lb");
  const aLb = (v: number) => (unidad === "g" ? v / GRAMOS_POR_LIBRA : v);
  // Pollo vivo
  const [aves, setAves] = useState(ini ? String(ini.aves) : "1");
  const [peso, setPeso] = useState(ini ? String(ini.pesoLb) : "");
  const [pesos, setPesos] = useState<string[]>(ini && iniPorAve ? ini.pesosLb.map(String) : [""]);
  const [modoPeso, setModoPeso] = useState<"total" | "aves">(ini && iniPorAve ? "aves" : "total");
  // Procesado: una fila por ave con su peso vivo y el peso que llegó al cliente
  const [filas, setFilas] = useState<FilaAve[]>(ini?.tipo === "Procesado" ? Array.from({ length: Math.max(1, ini.aves) }, (_, i) => ({ vivo: ini.vivoAveLb ? String(Math.round(ini.vivoAveLb * 100) / 100) : "", cliente: iniPorAve ? String(ini.pesosLb[i]) : "" })) : [{ vivo: "", cliente: "" }]);
  const [modoCliente, setModoCliente] = useState<"ave" | "total">(ini?.tipo === "Procesado" && !iniPorAve ? "total" : "ave");
  const [totalCliente, setTotalCliente] = useState(ini?.tipo === "Procesado" && !iniPorAve ? String(ini.pesoLb) : "");
  const [textoLista, setTextoLista] = useState("");
  // Cobro
  const [precio, setPrecio] = useState(admin ? String(ini ? ini.precioLb : precioInicial ?? 0) : "");
  const [modoCobro, setModoCobro] = useState<ModoCobro>(ini?.importe != null ? "importe" : "libra");
  const [importe, setImporte] = useState(ini?.importe != null ? String(ini.importe) : "");
  const [precioPollo, setPrecioPollo] = useState("");
  const [envio, setEnvio] = useState(ini && ini.envio > 0 ? String(ini.envio) : "");
  const envioNum = num(envio);

  const procesado = tipo === "Procesado";
  const filasUsadas = filas.filter((f) => num(f.vivo) > 0 || num(f.cliente) > 0);
  const vivosLb = filasUsadas.map((f) => aLb(num(f.vivo)));
  const clientesLb = filasUsadas.map((f) => aLb(num(f.cliente)));
  const totalVivo = vivosLb.reduce((s, v) => s + v, 0);
  const avesProc = filasUsadas.length;
  const clienteProc = modoCliente === "ave" ? clientesLb.reduce((s, v) => s + v, 0) : aLb(num(totalCliente));

  const avesNum = procesado ? avesProc : Number(aves) || 0;
  const pesosLb = pesos.slice(0, Math.max(0, Math.min(Number(aves) || 0, 200))).map(Number).map((v) => aLb(v));
  const pesoLb = procesado ? clienteProc : modoPeso === "aves" ? pesosLb.reduce((s, v) => s + v, 0) : aLb(Number(peso));
  const cobro = calcularCobro(modoCobro, { libras: pesoLb, aves: avesNum, precioLb: Number(precio) || 0, importe: Number(importe) || 0, precioPollo: Number(precioPollo) || 0 });
  const merma = useMemo(() => calcularMerma(totalVivo, pesoLb, cobro.precioLb, procesado && totalVivo > 0), [totalVivo, pesoLb, cobro.precioLb, procesado]);
  const semaforo = merma.semaforo === "verde" ? "Bien" : merma.semaforo === "rojo" ? "Mal" : "Atención";
  const faltanPesos = procesado && filasUsadas.some((f) => !(num(f.vivo) > 0) || (modoCliente === "ave" && !(num(f.cliente) > 0)));

  const cambiarFila = (i: number, campo: keyof FilaAve, valor: string) => setFilas((a) => a.map((f, j) => (j === i ? { ...f, [campo]: valor } : f)));
  const agregarFila = () => {
    setFilas((a) => [...a, { vivo: "", cliente: "" }]);
    setTimeout(() => document.getElementById(`ave-vivo-${filas.length}`)?.focus(), 0);
  };
  const quitarFila = (i: number) => setFilas((a) => (a.length === 1 ? [{ vivo: "", cliente: "" }] : a.filter((_, j) => j !== i)));
  const cargarLista = () => {
    const l = leerListaPesos(textoLista, unidad === "g" ? "g" : "lb");
    if (!l.pesosLb.length) return;
    setFilas(l.pesosLb.map((p) => ({ vivo: String(unidad === "g" ? Math.round(p * GRAMOS_POR_LIBRA) : p), cliente: "" })));
    setTextoLista("");
  };
  const campoCelda = "min-h-12 w-full min-w-24 rounded-lg border border-gray-300 bg-card px-2 text-base tabular-nums";

  return <Tarjeta><h2>{ini ? "Corregir venta" : "Nueva venta"}</h2>{ini && <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">La venta anterior quedó anulada. Revisa los datos, agrega lo que faltó (por ejemplo el envío) y guarda: se crea una venta nueva.</p>}<form action={action} className="rejilla-formulario venta-formulario">
    <input type="hidden" name="id_lote" value={loteId} /><IdOperacion valor={idOperacion} />
    <fieldset className="grupo-chips campo-completo"><legend>¿Qué vendes?</legend><div className="chips">{(["Vivo", "Procesado"] as const).map((opcion) => <label className="chip-opcion" key={opcion}><input type="radio" name="tipo_producto" value={opcion} checked={tipo === opcion} onChange={() => setTipo(opcion)} /><span>{opcion === "Vivo" ? "🐔 Pollo vivo" : "🔪 Procesado"}</span></label>)}</div></fieldset>
    <Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={ini?.fecha ?? fecha} required /></Campo>
    <Campo etiqueta="Cliente (opcional)"><input name="cliente" placeholder="Consumidor final" defaultValue={ini?.cliente ?? ""} /></Campo>
    <fieldset className="grupo-chips campo-completo"><legend>Unidad del peso</legend><div className="chips">{(["lb", "g"] as const).map((opcion) => <label className="chip-opcion" key={opcion}><input type="radio" name="unidad_peso" value={opcion} checked={unidad === opcion} onChange={() => setUnidad(opcion)} /><span>{opcion}</span></label>)}</div></fieldset>

    {!procesado && <>
      <CampoNumero etiqueta="Aves vendidas" unidad="aves" name="aves" type="number" min="1" step="1" inputMode="numeric" value={aves} onChange={(e) => setAves(e.target.value)} required />
      <fieldset className="grupo-chips"><legend>Cómo registrar el peso</legend><div className="chips">{(["total", "aves"] as const).map((opcion) => <label className="chip-opcion" key={opcion}><input type="radio" checked={modoPeso === opcion} onChange={() => setModoPeso(opcion)} /><span>{opcion === "total" ? "Peso total" : "Peso por ave"}</span></label>)}</div></fieldset>
      {modoPeso === "total" ? <CampoNumero etiqueta="Peso entregado" unidad={unidad} name="peso_total" type="number" min="0.01" step="any" inputMode="decimal" value={peso} onChange={(e) => setPeso(e.target.value)} required /> : <div className="campo-completo rejilla-formulario">{Array.from({ length: Math.max(1, Math.min(Number(aves) || 1, 200)) }, (_, index) => <CampoNumero key={index} etiqueta={`Peso ave ${index + 1}`} unidad={unidad} name="peso_ave" type="number" min="0.01" step="any" inputMode="decimal" value={pesos[index] ?? ""} onChange={(e) => setPesos((actual) => Array.from({ length: Math.max(1, Math.min(Number(aves) || 1, 200)) }, (_, i) => i === index ? e.target.value : actual[i] ?? ""))} required />)}</div>}
      <input type="hidden" name="modo_peso" value={modoPeso} />
    </>}

    {procesado && <section className="campo-completo space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-3">
      <h3 className="text-base font-semibold text-gray-900">Pollos de esta venta</h3>
      <div className="chips" role="radiogroup" aria-label="Peso que llegó al cliente">{(["ave", "total"] as const).map((m) => <label className="chip-opcion" key={m}><input type="radio" checked={modoCliente === m} onChange={() => setModoCliente(m)} /><span>{m === "ave" ? "Peso al cliente por ave" : "Peso al cliente total"}</span></label>)}</div>
      <div className="max-w-full overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-gray-700"><th className="p-1">Ave</th><th className="p-1">Peso vivo ({unidad})</th>{modoCliente === "ave" && <th className="p-1">Llegó al cliente ({unidad})</th>}{modoCliente === "ave" && <th className="p-1 text-right">Merma</th>}<th /></tr></thead>
          <tbody>{filas.map((f, i) => {
            const v = aLb(num(f.vivo)); const cl = aLb(num(f.cliente));
            const m = v > 0 && cl > 0 ? ((v - cl) / v) * 100 : null;
            return <tr key={i}>
              <td className="p-1 font-semibold text-gray-900">#{i + 1}</td>
              <td className="p-1"><input id={`ave-vivo-${i}`} aria-label={`Peso vivo ave ${i + 1}`} className={campoCelda} type="number" inputMode="decimal" min="0" step="any" value={f.vivo} onChange={(e) => cambiarFila(i, "vivo", e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (modoCliente === "ave") document.getElementById(`ave-cliente-${i}`)?.focus(); else agregarFila(); } }} /></td>
              {modoCliente === "ave" && <td className="p-1"><input id={`ave-cliente-${i}`} aria-label={`Peso al cliente ave ${i + 1}`} className={campoCelda} type="number" inputMode="decimal" min="0" step="any" value={f.cliente} onChange={(e) => cambiarFila(i, "cliente", e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); agregarFila(); } }} /></td>}
              {modoCliente === "ave" && <td className="p-1 text-right tabular-nums text-gray-800">{m === null ? "—" : `${m.toFixed(1)} %`}</td>}
              <td className="p-1"><button type="button" aria-label={`Quitar ave ${i + 1}`} onClick={() => quitarFila(i)} className="min-h-11 min-w-11 rounded-lg text-red-700">✕</button></td>
            </tr>;
          })}</tbody>
        </table>
      </div>
      <button type="button" onClick={agregarFila} className="min-h-12 w-full rounded-full border-2 border-emerald-600 bg-card px-5 font-semibold text-emerald-800 sm:w-auto">+ Agregar ave</button>
      {modoCliente === "total" && <CampoNumero etiqueta="Peso total que llegó al cliente" unidad={unidad} type="number" min="0.01" step="any" inputMode="decimal" value={totalCliente} onChange={(e) => setTotalCliente(e.target.value)} required />}
      <details><summary className="cursor-pointer text-sm font-semibold text-emerald-800">Pegar lista de pesos vivos</summary>
        <div className="mt-2 space-y-2"><textarea value={textoLista} onChange={(e) => setTextoLista(e.target.value)} rows={4} placeholder={"1. 7.10\n2. 6.85\n…"} className="w-full rounded-xl border border-gray-300 bg-card p-3 font-mono text-base" /><button type="button" onClick={cargarLista} className="min-h-11 rounded-full bg-primary px-4 font-semibold text-primary-foreground">Cargar en la tabla</button></div>
      </details>
      <p className="rounded-lg bg-card p-2 text-sm tabular-nums text-gray-900"><strong>{avesProc}</strong> aves · <strong>{totalVivo.toFixed(2)} lb</strong> vivas · <strong>{clienteProc.toFixed(2)} lb</strong> al cliente{totalVivo > 0 && clienteProc > 0 ? ` · merma ${(totalVivo - clienteProc).toFixed(2)} lb (${(((totalVivo - clienteProc) / totalVivo) * 100).toFixed(1)} %)` : ""}</p>
      {faltanPesos && <p role="alert" className="text-sm font-semibold text-red-700">Completa el peso vivo{modoCliente === "ave" ? " y el peso al cliente" : ""} de cada ave, o quita las filas vacías.</p>}
      {/* Lo que recibe el servidor */}
      <input type="hidden" name="aves" value={avesProc} />
      <input type="hidden" name="modo_peso" value={modoCliente === "ave" ? "aves" : "total"} />
      {modoCliente === "ave" ? filasUsadas.map((f, i) => <input key={i} type="hidden" name="peso_ave" value={f.cliente} />) : <input type="hidden" name="peso_total" value={totalCliente} />}
      <input type="hidden" name="preventa_lista" value={JSON.stringify(vivosLb.filter((v) => v > 0).map((v) => Math.round(v * 10000) / 10000))} />
    </section>}

    {admin && <>
      <fieldset className="grupo-chips campo-completo"><legend>Cómo cobras</legend><div className="chips">{MODOS_COBRO.map((m) => <label className="chip-opcion" key={m.valor}><input type="radio" name="modo_cobro" value={m.valor} checked={modoCobro === m.valor} onChange={() => setModoCobro(m.valor)} /><span>{m.texto}</span></label>)}</div></fieldset>
      {modoCobro === "libra" && <CampoNumero etiqueta="Precio por libra" unidad="USD/lb" name="precio" type="number" min="0.01" step="0.01" inputMode="decimal" value={precio} onChange={(e) => setPrecio(e.target.value)} required />}
      {modoCobro === "importe" && <CampoNumero etiqueta="Importe total cobrado" unidad="USD" name="importe_total" type="number" min="0.01" step="0.01" inputMode="decimal" value={importe} onChange={(e) => setImporte(e.target.value)} required />}
      <CampoNumero etiqueta="Envío (opcional)" unidad="USD" name="envio" type="number" min="0" step="0.01" inputMode="decimal" value={envio} onChange={(e) => setEnvio(e.target.value)} placeholder="0.00" />
      {modoCobro === "pollo" && <CampoNumero etiqueta="Precio por pollo" unidad="USD/ave" name="precio_pollo" type="number" min="0.01" step="0.01" inputMode="decimal" value={precioPollo} onChange={(e) => setPrecioPollo(e.target.value)} required />}
    </>}
    <Chips etiqueta="Forma de pago" name="forma_pago" opciones={["Efectivo", "Transferencia", "Crédito"]} valor={ini?.formaPago} />
    <details className="campo-completo"><summary>Más datos</summary><div className="rejilla-formulario">
      <Campo etiqueta="Teléfono (opcional)"><input name="telefono" type="tel" inputMode="tel" defaultValue={ini?.telefono ?? ""} /></Campo>
      <Campo etiqueta="Lugar de entrega"><input name="lugar" defaultValue={ini?.lugar ?? ""} /></Campo>
      <Campo etiqueta="Observación"><input name="obs" defaultValue={ini?.obs ?? ""} /></Campo>
      <label className="campo-completo flex min-h-12 items-center gap-3"><input className="h-5 w-5" type="checkbox" name="entregado" value="si" defaultChecked={ini ? ini.entregado : true} /><span><strong>Sí, entregado</strong><small className="block text-slate-600">Marca No si es un encargo pagado o registrado que aún no se entrega; aparecerá en el filtro Por entregar.</small></span></label>
    </div></details>
    {admin && <section className="campo-completo" aria-live="polite"><h3>Total a cobrar</h3><p className="kpi-grande">{moneda(cobro.total + envioNum)}</p>{envioNum > 0 && <p className="tabular-nums">Pollo {moneda(cobro.total)} + envío {moneda(envioNum)}</p>}<p>{pesoLb.toFixed(2)} lb · {Math.round(pesoLb * GRAMOS_POR_LIBRA)} g{procesado ? ` · ${avesProc} aves` : ""}</p><p><strong>Precio promedio: {pesoLb > 0 ? `$${cobro.precioLb.toFixed(4)} por lb` : "escribe el peso"}</strong>{modoCobro === "pollo" && avesNum > 0 ? ` · ${avesNum} pollos × $${(Number(precioPollo) || 0).toFixed(2)}` : ""}</p>
      {!procesado ? <Aviso tipo="exito">Pollo vivo: el cliente pesa el mismo pollo vivo, no hay merma.</Aviso> : totalVivo > 0 && pesoLb > 0 ? <div><p>Peso vivo: {totalVivo.toFixed(2)} lb · Merma: {Number(merma.mermaLb).toFixed(2)} lb ({Number(merma.mermaG).toFixed(0)} g), {Number(merma.mermaPct).toFixed(1)}% · Rendimiento: {Number(merma.rendimientoPct).toFixed(1)}%</p><p><span className={`semaforo semaforo-${semaforo.toLowerCase()}`}>{semaforo}</span></p></div> : <Aviso tipo="exito">Escribe el peso vivo y el peso al cliente para ver la merma.</Aviso>}
    </section>}
    <div className="campo-completo venta-formulario-pie"><Boton className="w-full" type="submit" disabled={procesado && (avesProc === 0 || faltanPesos)}>Guardar venta</Boton></div>
  </form></Tarjeta>;
}
