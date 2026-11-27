import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { saldoVenta, estadoPago } from "@/lib/ventas";
import { Aviso, EstadoVacio, Pestanas } from "@/components/ui";
import { FormularioVenta } from "@/components/venta/formulario";
import { ListaVentas, type VentaLista } from "@/components/venta/lista-ventas";
import { crearVenta } from "./actions";

export default async function Ventas({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ filtro?: string; mensaje?: string; error?: string; id_operacion?: string }> }) {
  const { supabase, perfil } = await exigirUsuario();
  const { id } = await params;
  const loteId = decodeURIComponent(id);
  const { filtro = "Todas", mensaje, error, id_operacion } = await searchParams;
  const { data: lote } = await supabase.from("lotes").select("id_lote,estado").eq("id_lote", loteId).maybeSingle();
  if (!lote) notFound();
  const admin = perfil.rol === "admin";
  const [{ data: ventas }, { data: muestra }, precioDefault] = await Promise.all([
    supabase.from(admin ? "v_ventas_admin" : "v_ventas_op").select("*").eq("id_lote", loteId).order("fecha", { ascending: false }),
    supabase.from("pesaje_individual").select("peso_vivo_lb").eq("id_lote", loteId).is("lote_faena", null).eq("es_outlier", false),
    admin ? supabase.from("parametros").select("valor").eq("nombre", "PRECIO_LB_DEFAULT").maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const ventaIds = (ventas ?? []).map((v) => v.id_venta);
  const { data: pagos } = admin && ventaIds.length ? await supabase.from("pagos_venta").select("id_venta,monto,fecha,forma_pago").in("id_venta", ventaIds) : { data: [] };
  const promedio = muestra?.length ? muestra.reduce((s, p) => s + Number(p.peso_vivo_lb), 0) / muestra.length : null;
  const rows = (ventas ?? []).map((venta) => {
    const pagosVenta = (pagos ?? []).filter((p) => p.id_venta === venta.id_venta);
    const saldo = admin ? saldoVenta(Number(venta.ingreso_usd ?? 0), pagosVenta.map((p) => Number(p.monto))) : null;
    const pago = admin ? estadoPago(Number(venta.ingreso_usd ?? 0), pagosVenta.map((p) => Number(p.monto))) : null;
    return { ...venta, saldo, pago, pagos: pagosVenta.map((p) => ({ monto: Number(p.monto), fecha: p.fecha, forma_pago: p.forma_pago })) } as VentaLista;
  }).filter((v) => filtro === "Todas" || (filtro === "Por autorizar" && v.estado_venta === "Progreso") || (filtro === "Por entregar" && !v.entregado && v.estado_venta !== "Anulada") || (filtro === "Deben" && v.pago === "Debe") || (filtro === "Pagadas" && v.pago === "Pagada"));
  const formulario = lote.estado === "Activo" ? <FormularioVenta action={crearVenta} loteId={loteId} admin={admin} fecha={hoyGranja()} idOperacion={id_operacion ?? crypto.randomUUID()} promedioPreventa={promedio} {...(admin ? { precioInicial: Number(precioDefault?.data?.valor ?? 0) } : {})} /> : undefined;
  return <main className="panel">
    <h1>Ventas del lote</h1>
    {error && <Aviso>{error}</Aviso>}{mensaje && <Aviso tipo="exito">{mensaje}</Aviso>}
    {formulario && <ListaVentas ventas={[]} loteId={loteId} admin={admin} fecha={hoyGranja()} formulario={formulario} />}
    <Pestanas activa={filtro} opciones={admin ? ["Todas", "Por autorizar", "Por entregar", "Deben", "Pagadas"] : ["Todas", "Por entregar"]} baseHref={`/lotes/${encodeURIComponent(id)}/ventas`} />
    {rows.length === 0 ? <EstadoVacio titulo="Sin ventas" detalle="Las ventas del lote aparecerán aquí." /> : <ListaVentas ventas={rows} loteId={loteId} admin={admin} fecha={hoyGranja()} />}
  </main>;
}
