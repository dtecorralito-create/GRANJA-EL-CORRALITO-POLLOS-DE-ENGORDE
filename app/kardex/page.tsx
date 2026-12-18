import { exigirUsuario } from "@/lib/auth";
import type { MovimientoCaja } from "@/lib/db/tipos-finanzas";
import { TablaKardex } from "@/components/finanzas/TablaKardex";

function agregar(out: MovimientoCaja[], r: Record<string, unknown>, tipo: "Ingreso" | "Egreso", categoria: string, concepto: string, monto: unknown, lote: unknown) {
  const fecha = String(r.fecha ?? "");
  const valor = Number(monto ?? 0);
  if (fecha && Number.isFinite(valor) && valor > 0) out.push({ fecha, tipo, categoria, concepto, monto: valor, id_lote: lote ? String(lote) : null });
}

export default async function Kardex() {
  const { supabase } = await exigirUsuario("admin");
  const [lotesQ, ventasQ, ingresosQ, comprasQ, gastosQ, sanidadQ, capitalQ, ajustesQ] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,fecha_ingreso,costo_pollito_total"),
    supabase.from("v_ventas_admin").select("id_venta,id_lote,fecha,ingreso_usd,estado_venta"),
    supabase.from("ingresos_lote").select("id_lote,fecha,tipo,total,pagado,estado").eq("estado", "Autorizado"),
    supabase.from("v_compras_alimento_admin").select("fecha,tipo_alimento,costo_total"),
    supabase.from("gastos_lote").select("id_lote,fecha,categoria,descripcion,monto,estado"),
    supabase.from("sanidad").select("id_lote,fecha,producto,monto_usd"),
    supabase.from("capital_movimientos").select("fecha,tipo,monto,concepto"),
    supabase.from("ajustes_alimento").select("fecha,tipo_alimento,motivo,monto_recibido,contraparte"),
  ]);
  const movimientos: MovimientoCaja[] = [];
  // Dinero recibido al vender alimento o por devolución al proveedor (las pérdidas no mueven caja).
  for (const a of ajustesQ.data ?? []) agregar(movimientos, a, "Ingreso", "Alimento", `${a.motivo === "Venta" ? "Venta" : "Devolución"} de ${a.tipo_alimento}${a.contraparte ? ` · ${a.contraparte}` : ""}`, a.monto_recibido, null);
  const lotePorId = new Map((lotesQ.data ?? []).map((l) => [l.id_lote, l]));
  for (const v of ventasQ.data ?? []) if (v.estado_venta === "Autorizada") agregar(movimientos, v, "Ingreso", "Ventas", `Venta ${v.id_venta}`, v.ingreso_usd, v.id_lote);
  for (const i of ingresosQ.data ?? []) if (i.pagado) agregar(movimientos, i, "Ingreso", "Ingresos del lote", i.tipo, i.total, i.id_lote);
  for (const c of comprasQ.data ?? []) agregar(movimientos, c, "Egreso", "Alimento", `Compra ${c.tipo_alimento}`, c.costo_total, null);
  // El lote guarda la fecha como fecha_ingreso: la compra de pollitos se registra ese día.
  for (const l of lotesQ.data ?? []) agregar(movimientos, { fecha: l.fecha_ingreso }, "Egreso", "Pollitos", `Compra de pollitos ${l.id_lote}`, l.costo_pollito_total, l.id_lote);
  // La pérdida de alimento no mueve caja (el alimento ya se pagó al comprarlo): solo es costo de los lotes.
  for (const g of gastosQ.data ?? []) if (g.estado === "Pagado" && g.categoria !== "Pérdida de alimento") agregar(movimientos, g, "Egreso", g.categoria, g.descripcion || g.categoria, g.monto, g.id_lote);
  for (const s of sanidadQ.data ?? []) agregar(movimientos, s, "Egreso", "Sanidad", s.producto, s.monto_usd, s.id_lote);
  for (const m of capitalQ.data ?? []) {
    const ingreso = ["Aporte de capital", "Ingreso extra", "Devolución Dueño", "Préstamo recibido"].includes(m.tipo);
    agregar(movimientos, m, ingreso ? "Ingreso" : "Egreso", m.tipo, m.concepto, m.monto, null);
  }
  return <main className="panel space-y-5"><header className="encabezado-pagina"><div><span className="estado-etiqueta">Administración</span><h1>Kárdex</h1><p>Libro de entradas, salidas y saldo de caja.</p></div></header><TablaKardex movimientos={movimientos} lotes={[...lotePorId.values()]} /></main>;
}
