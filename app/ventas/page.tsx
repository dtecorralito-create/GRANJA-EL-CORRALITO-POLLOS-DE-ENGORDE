import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { EstadoVacio, Pestanas } from "@/components/ui";
import { ListaVentas, type VentaLista } from "@/components/venta/lista-ventas";
import { estadoPago, saldoVenta } from "@/lib/ventas";

export default async function VentasGlobales({ searchParams }: { searchParams: Promise<{ filtro?: string }> }) {
  const { supabase, perfil } = await exigirUsuario();
  const admin = perfil.rol === "admin";
  const { filtro = "Todas" } = await searchParams;
  const [{ data: lotes }, { data: ventas }] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,estado,galpon").order("fecha_ingreso", { ascending: false }),
    supabase.from(admin ? "v_ventas_admin" : "v_ventas_op").select("*").order("fecha", { ascending: false }).limit(100),
  ]);
  const list = ventas ?? [];
  const { data: pagos } = admin && list.length ? await supabase.from("pagos_venta").select("id_venta,monto,fecha,forma_pago").in("id_venta", list.map((v) => v.id_venta)) : { data: [] };
  const rows = list.map((venta) => {
    const pagosVenta = (pagos ?? []).filter((p) => p.id_venta === venta.id_venta);
    const saldo = admin ? saldoVenta(Number(venta.ingreso_usd ?? 0), pagosVenta.map((p) => Number(p.monto))) : null;
    const pago = admin ? estadoPago(Number(venta.ingreso_usd ?? 0), pagosVenta.map((p) => Number(p.monto))) : null;
    return { ...venta, saldo, pago, pagos: pagosVenta.map((p) => ({ monto: Number(p.monto), fecha: p.fecha, forma_pago: p.forma_pago })) } as VentaLista;
  }).filter((v) => filtro === "Todas" || (filtro === "Por autorizar" && v.estado_venta === "Progreso") || (filtro === "Por entregar" && !v.entregado && v.estado_venta !== "Anulada") || (filtro === "Deben" && v.pago === "Debe") || (filtro === "Pagadas" && v.pago === "Pagada"));
  const lotesActivos = (lotes ?? []).filter((l) => l.estado === "Activo");
  return <main className="panel">
    <h1>Ventas</h1>
    <p>Ventas recientes de todos los lotes.</p>
    {lotesActivos.length > 0 && <section className="mb-5 rounded-xl border border-white/60 bg-white/75 p-4"><h2 className="mb-3 font-semibold">Nueva venta · elige un lote</h2><div className="flex flex-wrap gap-2">{lotesActivos.map((lote) => <Link className="boton boton-primario min-h-12" key={lote.id_lote} href={`/lotes/${encodeURIComponent(lote.id_lote)}/ventas`}>{lote.galpon || lote.id_lote}</Link>)}</div></section>}
    <Pestanas activa={filtro} opciones={admin ? ["Todas", "Por autorizar", "Por entregar", "Deben", "Pagadas"] : ["Todas", "Por entregar"]} baseHref="/ventas" />
    {rows.length ? <ListaVentas ventas={rows} loteId={rows[0].id_lote} admin={admin} fecha={new Date().toISOString().slice(0, 10)} /> : <EstadoVacio titulo="Sin ventas recientes" detalle="Las ventas registradas aparecerán aquí." />}
  </main>;
}
