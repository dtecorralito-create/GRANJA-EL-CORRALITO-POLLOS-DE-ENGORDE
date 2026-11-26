import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { estadoPago, saldoVenta } from "@/lib/ventas";
import { Aviso, Boton, Campo, CampoNumero, CabeceraFormulario, Chips, EstadoVacio, Pestanas, Tarjeta } from "@/components/ui";
import { PesosPorAve } from "@/components/ui/PesosPorAve";
import { IdOperacion } from "@/components/ui/IdOperacion";
import { anularVenta, autorizarVenta, borrarVenta, cambiarEntrega, crearVenta, registrarCobro } from "./actions";

const usd = (monto: number) => new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" }).format(monto);

export default async function Ventas({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ filtro?: string; mensaje?: string; error?: string; id_operacion?: string }> }) {
  const { supabase, perfil, user } = await exigirUsuario();
  const { id } = await params;
  const loteId = decodeURIComponent(id);
  const { filtro = "Todas", mensaje, error, id_operacion } = await searchParams;
  const { data: lote } = await supabase.from("lotes").select("id_lote,estado").eq("id_lote", loteId).maybeSingle();
  if (!lote) notFound();
  const admin = perfil.rol === "admin";
  const { data: ventas } = await supabase.from(admin ? "v_ventas_admin" : "v_ventas_op").select("*").eq("id_lote", loteId).order("fecha", { ascending: false });
  const { data: pagos } = admin ? await supabase.from("pagos_venta").select("id_venta,monto").in("id_venta", (ventas ?? []).map((v) => v.id_venta)) : { data: [] };
  const filas = (ventas ?? []).map((venta) => {
    const abonado = (pagos ?? []).filter((p) => p.id_venta === venta.id_venta).reduce((a, p) => a + Number(p.monto), 0);
    const saldo = admin ? saldoVenta(Number(venta.ingreso_usd ?? 0), (pagos ?? []).filter((p) => p.id_venta === venta.id_venta).map((p) => Number(p.monto))) : 0;
    return { ...venta, abonado, saldo, pago: admin ? estadoPago(Number(venta.ingreso_usd ?? 0), (pagos ?? []).filter((p) => p.id_venta === venta.id_venta).map((p) => Number(p.monto))) : "" };
  }).filter((venta) => filtro === "Todas" || (filtro === "Deben" && venta.pago === "Debe") || (filtro === "Pagadas" && venta.pago === "Pagada"));
  return <main className="panel">
    <CabeceraFormulario titulo="Ventas del lote" detalle={loteId} tema="ventas" />
    {error && <Aviso>{error}</Aviso>}
    {mensaje && <Aviso tipo="exito">{mensaje}</Aviso>}
    <p><Link href={`/lotes/${encodeURIComponent(id)}`}>← Volver a la ficha</Link></p>
    <Tarjeta><h2>Nueva venta</h2><form action={crearVenta} className="rejilla-formulario">
      <input type="hidden" name="id_lote" value={loteId} /><IdOperacion valor={id_operacion ?? crypto.randomUUID()} />
      <Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={hoyGranja()} required /></Campo>
      <Campo etiqueta="Cliente"><input name="cliente" defaultValue="Consumidor final" required /></Campo>
      <Campo etiqueta="Teléfono"><input name="telefono" type="tel" /></Campo><Campo etiqueta="Lugar de entrega"><input name="lugar" /></Campo>
      <PesosPorAve nombreCantidad="aves" />
      <CampoNumero etiqueta="Peso total si no ingresas pesos por ave" unidad="lb o g" name="peso_total" type="number" min="0" step="any" />
      <Chips etiqueta="Unidad del peso total" name="unidad_peso" opciones={["lb", "g"]} />
      {admin && <CampoNumero etiqueta="Precio por libra" unidad="USD/lb" name="precio" type="number" min="0.01" step="0.01" required />}
      <Chips etiqueta="Forma de pago" name="forma_pago" opciones={["Efectivo", "Transferencia", "Crédito"]} />
      <Chips etiqueta="¿Entregado?" name="entregado" opciones={["no", "si"]} />
      <Campo etiqueta="Observación"><input name="obs" /></Campo><Boton type="submit">Guardar venta</Boton>
    </form></Tarjeta>
    <Pestanas activa={filtro} opciones={["Todas", "Deben", "Pagadas"]} baseHref={`/lotes/${encodeURIComponent(id)}/ventas`} />
    {filas.length === 0 ? <EstadoVacio titulo="Sin ventas" detalle="Las ventas del lote aparecerán aquí." /> : <div className="rejilla-tarjetas">{filas.map((venta) => <Tarjeta key={venta.id_venta}>
      <h2>{venta.cliente || "Consumidor final"}</h2><p>{new Date(`${venta.fecha}T00:00:00`).toLocaleDateString("es-EC")} · {venta.aves_vendidas} aves · {venta.peso_pesado_lb} lb ({Math.round(Number(venta.peso_pesado_lb) * 453.59237)} g)</p>
      <p>Estado: {venta.estado_venta} · {venta.entregado ? "Entregado" : "Pendiente de entrega"} · {admin ? `Saldo: ${usd(venta.saldo)}` : ""}</p>
      {admin && <p>Total: {usd(Number(venta.ingreso_usd ?? 0))} · {venta.pago}</p>}
      {admin && venta.estado_venta === "Progreso" && <form action={autorizarVenta}><input type="hidden" name="id_lote" value={loteId} /><input type="hidden" name="id_venta" value={venta.id_venta} /><IdOperacion valor={crypto.randomUUID()} /><Boton>Autorizar</Boton></form>}
      {admin && venta.estado_venta !== "Anulada" && <form action={anularVenta}><input type="hidden" name="id_lote" value={loteId} /><input type="hidden" name="id_venta" value={venta.id_venta} /><Campo etiqueta="Motivo de anulación"><input name="motivo" required /></Campo><Boton variante="peligro">Anular</Boton></form>}
      {venta.estado_venta === "Progreso" && !venta.entregado && (admin || venta.created_by === user.id) && <form action={cambiarEntrega}><input type="hidden" name="id_lote" value={loteId} /><input type="hidden" name="id_venta" value={venta.id_venta} /><Boton variante="secundario">Marcar entregada</Boton></form>}
      {venta.estado_venta === "Progreso" && (admin || venta.created_by === user.id) && <form action={borrarVenta}><input type="hidden" name="id_lote" value={loteId} /><input type="hidden" name="id_venta" value={venta.id_venta} /><Boton variante="peligro">Borrar</Boton></form>}
      {admin && venta.estado_venta !== "Anulada" && venta.saldo > 0 && <form action={registrarCobro}><input type="hidden" name="id_lote" value={loteId} /><input type="hidden" name="id_venta" value={venta.id_venta} /><IdOperacion valor={crypto.randomUUID()} /><CampoNumero etiqueta="Registrar abono" unidad="USD" name="monto" type="number" min="0.01" max={venta.saldo} step="0.01" required /><Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={hoyGranja()} required /></Campo><Chips etiqueta="Forma de pago" name="forma_pago" opciones={["Efectivo", "Transferencia", "Crédito"]} /><Boton>Guardar cobro</Boton></form>}
    </Tarjeta>)}</div>}
    {admin && lote.estado === "Activo" && <p><Link className="boton boton-secundario" href={`/lotes/${encodeURIComponent(id)}/gastos`}>Ver gastos del lote</Link></p>}
  </main>;
}
