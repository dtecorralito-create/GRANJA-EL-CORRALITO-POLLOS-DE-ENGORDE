﻿import { exigirUsuario } from "@/lib/auth";
import { EstadoVacio, Pestanas } from "@/components/ui";
import { ListaVentas, type VentaLista } from "@/components/venta/lista-ventas";
import { estadoPago, saldoVenta } from "@/lib/ventas";
import { SelectorLoteVenta, type OpcionLoteVenta } from "@/components/venta/selector-lote";

export default async function VentasGlobales({ searchParams }: { searchParams: Promise<{ filtro?: string }> }) {
  const { supabase, perfil } = await exigirUsuario();
  const admin = perfil.rol === "admin";
  const { filtro = "Todas" } = await searchParams;
  const [{ data: lotes }, { data: ventas }, { data: resumen }] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,estado,galpon,fecha_ingreso").order("fecha_ingreso", { ascending: false }),
    supabase.from(admin ? "v_ventas_admin" : "v_ventas_op").select("*").order("fecha", { ascending: false }).limit(100),
    supabase.from("v_lotes_resumen").select("id_lote,aves_vivas"),
  ]);
  const list = ventas ?? [];
  const { data: pagos } = admin && list.length ? await supabase.from("pagos_venta").select("id_venta,monto,fecha,forma_pago").in("id_venta", list.map((v) => v.id_venta)) : { data: [] };
  const rows = list.map((venta) => {
    const pagosVenta = (pagos ?? []).filter((p) => p.id_venta === venta.id_venta);
    const saldo = admin ? saldoVenta(Number(venta.ingreso_usd ?? 0), pagosVenta.map((p) => Number(p.monto))) : null;
    const pago = admin ? estadoPago(Number(venta.ingreso_usd ?? 0), pagosVenta.map((p) => Number(p.monto))) : null;
    return { ...venta, saldo, pago, pagos: pagosVenta.map((p) => ({ monto: Number(p.monto), fecha: p.fecha, forma_pago: p.forma_pago })) } as VentaLista;
  }).filter((v) => filtro === "Todas" || (filtro === "Por autorizar" && v.estado_venta === "Progreso") || (filtro === "Por entregar" && !v.entregado && v.estado_venta !== "Anulada") || (filtro === "Deben" && v.pago === "Debe") || (filtro === "Pagadas" && v.pago === "Pagada"));
  const opcionesLote: OpcionLoteVenta[] = (lotes ?? []).filter((l) => l.estado === "Activo").map((l) => ({ id: l.id_lote, codigo: l.galpon || l.id_lote, dia: Math.max(1, Math.floor((Date.now() - new Date(`${l.fecha_ingreso}T12:00:00`).getTime()) / 86400000) + 1), avesVivas: Number(resumen?.find((r) => r.id_lote === l.id_lote)?.aves_vivas ?? 0) }));
  return <main className="panel">
    <h1>Ventas</h1>
    <p>Ventas recientes de todos los lotes.</p>
    {opcionesLote.length > 0 && <section className="mb-5 rounded-xl border border-white/60 bg-white/75 p-4"><h2 className="mb-3 font-semibold">Nueva venta</h2><SelectorLoteVenta lotes={opcionesLote} destino="global" /></section>}
    <Pestanas activa={filtro} opciones={admin ? ["Todas", "Por autorizar", "Por entregar", "Deben", "Pagadas"] : ["Todas", "Por entregar"]} baseHref="/ventas" />
    {rows.length ? <ListaVentas ventas={rows} loteId={rows[0].id_lote} admin={admin} puedeAutorizar={Boolean(perfil.es_super)} fecha={new Date().toISOString().slice(0, 10)} /> : <EstadoVacio titulo="Sin ventas recientes" detalle="Las ventas registradas aparecerán aquí." />}
  </main>;
}
