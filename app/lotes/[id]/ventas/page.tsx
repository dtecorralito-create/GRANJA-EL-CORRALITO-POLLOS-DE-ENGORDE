import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { estadoPago, saldoVenta } from "@/lib/ventas";
import { Aviso, Boton, Campo, CampoNumero, Chips, EstadoVacio, Pestanas, Tarjeta } from "@/components/ui";
import { IdOperacion } from "@/components/ui/IdOperacion";
import { FormularioVenta } from "@/components/venta/formulario";
import { anularVenta, autorizarVenta, cambiarEntrega, crearVenta, registrarCobro } from "./actions";

const usd = (monto: number) => new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" }).format(monto);

export default async function Ventas({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ filtro?: string; mensaje?: string; error?: string; id_operacion?: string }> }) {
  const { supabase, perfil } = await exigirUsuario();
  const { id } = await params;
  const loteId = decodeURIComponent(id);
  const { filtro = "Todas", mensaje, error, id_operacion } = await searchParams;
  const { data: lote } = await supabase.from("lotes").select("id_lote,estado").eq("id_lote", loteId).maybeSingle();
  if (!lote) notFound();
  const admin = perfil.rol === "admin";
  const { data: ventas } = await supabase.from(admin ? "v_ventas_admin" : "v_ventas_op").select("*").eq("id_lote", loteId).order("fecha", { ascending: false });
  const { data: pagos } = admin && ventas?.length ? await supabase.from("pagos_venta").select("id_venta,monto").in("id_venta", ventas.map((v) => v.id_venta)) : { data: [] };
  const { data: muestra } = await supabase.from("pesaje_individual").select("peso_vivo_lb").eq("id_lote", loteId).is("lote_faena", null).eq("es_outlier", false);
  const pesoPromedio = muestra?.length ? muestra.reduce((suma, fila) => suma + Number(fila.peso_vivo_lb), 0) / muestra.length : null;
  const precioDefault = admin ? await supabase.from("parametros").select("valor").eq("nombre", "PRECIO_LB_DEFAULT").maybeSingle() : null;
  const filas = (ventas ?? []).map((venta) => {
    const pagosVenta = (pagos ?? []).filter((p) => p.id_venta === venta.id_venta).map((p) => Number(p.monto));
    const saldo = admin ? saldoVenta(Number(venta.ingreso_usd ?? 0), pagosVenta) : null;
    const pago = admin ? estadoPago(Number(venta.ingreso_usd ?? 0), pagosVenta) : null;
    const entregaPendiente = !venta.entregado;
    const coincide = filtro === "Todas" || (filtro === "Por entregar" && entregaPendiente) || (filtro === "Deben" && pago === "Debe") || (filtro === "Pagadas" && pago === "Pagada");
    return { ...venta, saldo, pago, coincide };
  }).filter((venta) => venta.coincide);
  return <main className="panel">
    <h1>Ventas del lote</h1>
    {error && <Aviso>{error}</Aviso>}{mensaje && <Aviso tipo="exito">{mensaje}</Aviso>}
    {lote.estado === "Activo" && <FormularioVenta action={crearVenta} loteId={loteId} admin={admin} fecha={hoyGranja()} idOperacion={id_operacion ?? crypto.randomUUID()} promedioPreventa={pesoPromedio} {...(admin ? { precioInicial: Number(precioDefault?.data?.valor ?? 0) } : {})} />}
    <Pestanas activa={filtro} opciones={admin ? ["Todas", "Por entregar", "Deben", "Pagadas"] : ["Todas", "Por entregar"]} baseHref={`/lotes/${encodeURIComponent(id)}/ventas`} />
    {filas.length === 0 ? <EstadoVacio titulo="Sin ventas" detalle="Las ventas del lote aparecerán aquí." /> : <div className="rejilla-tarjetas">{filas.map((venta) => <Tarjeta key={venta.id_venta}>
      <h2>{venta.cliente || "Consumidor final"}</h2><p>{new Date(`${venta.fecha}T00:00:00`).toLocaleDateString("es-EC")} · {venta.aves_vendidas} aves</p>
      <p>Estado: {venta.estado_venta} · {venta.entregado ? "Entregado" : "Pendiente de entrega"}</p>
      {admin && <><p>{Number(venta.peso_pesado_lb ?? 0).toFixed(2)} lb · Total: {usd(Number(venta.ingreso_usd ?? 0))}</p><p>Saldo: {usd(venta.saldo ?? 0)} · {venta.pago}{venta.peso_vivo_real && venta.merma_lb !== null ? ` · Merma ${Number(venta.merma_lb).toFixed(2)} lb (${Number(venta.merma_pct).toFixed(1)}%) · Rendimiento ${Number(venta.rendimiento_pct).toFixed(1)}%` : ""}</p></>}
      {admin && venta.estado_venta === "Progreso" && <form action={autorizarVenta}><input type="hidden" name="id_lote" value={loteId} /><input type="hidden" name="id_venta" value={venta.id_venta} /><IdOperacion valor={crypto.randomUUID()} /><Boton>Autorizar</Boton></form>}
      {admin && venta.estado_venta !== "Anulada" && <form action={anularVenta}><input type="hidden" name="id_lote" value={loteId} /><input type="hidden" name="id_venta" value={venta.id_venta} /><Campo etiqueta="Motivo de anulación"><input name="motivo" required /></Campo><Boton variante="peligro">Anular</Boton></form>}
      {venta.estado_venta !== "Anulada" && !venta.entregado && <form action={cambiarEntrega}><input type="hidden" name="id_lote" value={loteId} /><input type="hidden" name="id_venta" value={venta.id_venta} /><Boton variante="secundario">Entregar</Boton></form>}
      {admin && venta.estado_venta !== "Anulada" && (venta.saldo ?? 0) > 0 && <form action={registrarCobro}><input type="hidden" name="id_lote" value={loteId} /><input type="hidden" name="id_venta" value={venta.id_venta} /><IdOperacion valor={crypto.randomUUID()} /><CampoNumero etiqueta="Abonar" unidad="USD" name="monto" type="number" min="0.01" max={venta.saldo ?? undefined} step="0.01" required /><Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={hoyGranja()} required /></Campo><Chips etiqueta="Forma de pago" name="forma_pago" opciones={["Efectivo", "Transferencia", "Crédito"]} /><Boton>Guardar cobro</Boton></form>}
    </Tarjeta>)}</div>}
  </main>;
}
