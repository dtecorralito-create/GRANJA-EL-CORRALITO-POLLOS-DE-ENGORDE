import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { TIPOS_ALIMENTO } from "@/lib/alimento";
import { FormularioCompra, FormularioEntrega } from "@/components/alimento/FormulariosAlimento";
import { Aviso, EstadoVacio, Tarjeta } from "@/components/ui";

const lb = (n: number) => `${n.toFixed(2)} lb (${(n * 453.59237).toFixed(0)} g)`;
export default async function PaginaBodega({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; mensaje?: string; id_operacion?: string }> }) {
  const { id } = await params;
  const query = await searchParams;
  const { supabase, perfil } = await exigirUsuario();
  const [{ data: lote }, { data: bodega }, { data: compras }, { data: entregas }, { data: parametros }] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,estado").eq("id_lote", id).maybeSingle(),
    supabase.from("v_bodega_alimento").select("tipo_alimento,saldo_lb,costo_promedio_lb"),
    perfil.rol === "admin" ? supabase.from("v_compras_alimento_admin").select("id_compra,fecha,tipo_alimento,cantidad,unidad,lb_por_bulto,cantidad_lb,costo_total,costo_lb,proveedor").order("fecha", { ascending: false }).limit(30) : Promise.resolve({ data: [] }),
    supabase.from("v_entregas_alimento").select("id_entrega,fecha,tipo_alimento,cantidad_lb,costo_lb").eq("id_lote", id).order("fecha", { ascending: false }).limit(30),
    supabase.from("parametros").select("valor").eq("nombre", "BULTO_LB").maybeSingle(),
  ]);
  if (!lote) notFound();
  const stock = Object.fromEntries((bodega ?? []).map((fila) => [fila.tipo_alimento, Number(fila.saldo_lb)]));
  const lbBulto = Number(parametros?.valor ?? 100);
  return <main className="contenido">
    <h1>Bodega de alimento</h1>
    <p>Existencias de bodega y movimientos del lote.</p>
    {query.error && <Aviso>{query.error}</Aviso>}{query.mensaje && <Aviso tipo="exito">{query.mensaje}</Aviso>}
    <Tarjeta><h2>Saldo por tipo</h2><ul>{TIPOS_ALIMENTO.map((tipo) => <li key={tipo}>{tipo}: <strong>{lb(stock[tipo] ?? 0)}</strong> · {((stock[tipo] ?? 0) / lbBulto).toFixed(2)} bultos</li>)}</ul></Tarjeta>
    {perfil.rol === "admin" && <FormularioCompra idLote={id} fecha={hoyGranja()} lbPorBulto={lbBulto} idOperacion={query.id_operacion ?? randomUUID()} />}
    {lote.estado === "Activo" && <FormularioEntrega idLote={id} fecha={hoyGranja()} stock={stock} idOperacion={randomUUID()} lbPorBulto={lbBulto} />}
    {perfil.rol === "admin" && <Tarjeta><h2>Historial de compras</h2>{compras?.length ? <ul>{compras.map((c) => <li key={c.id_compra}>{c.fecha} · {c.tipo_alimento} · {c.cantidad} {c.unidad} · {lb(Number(c.cantidad_lb))} · ${Number(c.costo_total).toFixed(2)} · ${Number(c.costo_lb).toFixed(4)}/lb {c.proveedor ? `· ${c.proveedor}` : ""}</li>)}</ul> : <EstadoVacio titulo="Sin compras" detalle="Las compras registradas aparecerán aquí." />}</Tarjeta>}
    <Tarjeta><h2>Historial de entregas al lote</h2>{entregas?.length ? <ul>{entregas.map((e) => <li key={e.id_entrega}>{e.fecha} · {e.tipo_alimento} · {lb(Number(e.cantidad_lb))}{perfil.rol === "admin" && ` · $${(Number(e.costo_lb ?? 0) * Number(e.cantidad_lb)).toFixed(2)}`}</li>)}</ul> : <EstadoVacio titulo="Sin entregas" detalle="Las entregas de alimento aparecerán aquí." />}</Tarjeta>
  </main>;
}
