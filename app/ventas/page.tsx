import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { Navegacion, EstadoVacio, Tarjeta } from "@/components/ui";

export default async function VentasGlobales() {
  const { supabase, perfil } = await exigirUsuario();
  const admin = perfil.rol === "admin";
  const [{ data: lotes }, { data: ventas }] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,estado,galpon").order("fecha_ingreso", { ascending: false }),
    supabase.from(admin ? "v_ventas_admin" : "v_ventas_op").select("id_venta,id_lote,fecha,cliente,aves_vendidas,estado_venta,entregado,ingreso_usd").order("fecha", { ascending: false }).limit(10),
  ]);
  const lotesTodos = lotes ?? [];
  const lotesActivos = lotesTodos.filter((lote) => lote.estado === "Activo");
  const nombres = new Map(lotesTodos.map((lote) => [lote.id_lote, lote.galpon]));
  return <><main className="panel"><h1>Ventas</h1><p>Elige el lote activo para registrar una venta.</p>
    {lotesActivos.length ? <div className="rejilla-tarjetas">{lotesActivos.map((lote) => <Tarjeta key={lote.id_lote}><h2>{lote.galpon || lote.id_lote}</h2><Link className="boton boton-primario" href={`/lotes/${encodeURIComponent(lote.id_lote)}/ventas`}>Abrir ventas</Link></Tarjeta>)}</div> : <EstadoVacio titulo="Sin lotes activos" detalle="Activa un lote para registrar ventas." />}
    <h2>Ventas recientes</h2>
    {ventas?.length ? <div className="rejilla-tarjetas">{ventas.map((venta) => <Tarjeta key={venta.id_venta}><Link href={`/lotes/${encodeURIComponent(venta.id_lote)}/ventas`}><strong>{nombres.get(venta.id_lote) || venta.id_lote}</strong></Link><p>{venta.cliente || "Consumidor final"} · {venta.aves_vendidas} aves · {venta.estado_venta}</p><p>{new Date(`${venta.fecha}T00:00:00`).toLocaleDateString("es-EC")}{admin ? ` · $${Number(venta.ingreso_usd ?? 0).toFixed(2)}` : ""}</p></Tarjeta>)}</div> : <EstadoVacio titulo="Sin ventas recientes" detalle="Las ventas registradas aparecerán aquí." />}
  </main><Navegacion actual="Ventas" /></>;
}
