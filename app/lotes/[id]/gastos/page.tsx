import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { Aviso, EstadoVacio, Tarjeta } from "@/components/ui";
import { FormularioGasto } from "@/components/gastos/FormularioGasto";
import { ConfirmarBorradoGasto } from "@/components/gastos/ConfirmarBorradoGasto";
import { borrarGasto, guardarGasto } from "./actions";

const categorias = ["Mano de obra", "Energía eléctrica", "Agua", "Gas / Calefacción", "Cama / Viruta", "Transporte", "Mantenimiento", "Otros"];
const usd = (monto: number) => new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" }).format(monto);

export default async function Gastos({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; mensaje?: string; id_operacion?: string }> }) {
  const { supabase } = await exigirUsuario("admin");
  const { id } = await params;
  const query = await searchParams;
  const loteId = decodeURIComponent(id);
  const { data: lote } = await supabase.from("lotes").select("id_lote").eq("id_lote", loteId).maybeSingle();
  if (!lote) notFound();
  const [{ data: gastos }, { data: entregas }, { data: sanidad }] = await Promise.all([
    supabase.from("gastos_lote").select("*").eq("id_lote", loteId).order("fecha", { ascending: false }),
    supabase.from("v_entregas_alimento").select("fecha,cantidad_lb,costo_lb").eq("id_lote", loteId),
    supabase.from("v_sanidad_admin").select("fecha,producto,monto_usd").eq("id_lote", loteId),
  ]);
  const totalGastos = (gastos ?? []).reduce((total, gasto) => total + Number(gasto.monto), 0);
  const totalAlimento = (entregas ?? []).reduce((total, entrega) => total + Number(entrega.cantidad_lb) * Number(entrega.costo_lb ?? 0), 0);
  const totalSanidad = (sanidad ?? []).reduce((total, fila) => total + Number(fila.monto_usd ?? 0), 0);
  return <main className="panel space-y-4">
    <p><Link href={`/lotes/${encodeURIComponent(id)}/ventas`}>← Volver a ventas</Link></p>
    {query.error && <Aviso>{query.error}</Aviso>}{query.mensaje && <Aviso tipo="exito">{query.mensaje}</Aviso>}
    <Tarjeta><h1>Gastos del lote</h1><p className="text-sm text-slate-600">El alimento se registra en Bodega y la sanidad en Control › Tratamientos.</p>
      <FormularioGasto action={guardarGasto} loteId={loteId} fecha={hoyGranja()} categorias={categorias} idOperacion={query.id_operacion ?? crypto.randomUUID()} />
    </Tarjeta>
    <Tarjeta><h2>Resumen del lote</h2><dl className="grid grid-cols-1 gap-2 sm:grid-cols-3 tabular-nums">
      <div><dt>Gastos registrados</dt><dd>{usd(totalGastos)}</dd></div><div><dt>Alimento consumido</dt><dd>{usd(totalAlimento)}</dd></div><div><dt>Sanidad y tratamientos</dt><dd>{usd(totalSanidad)}</dd></div>
    </dl><strong>Total incluyendo alimento y sanidad: {usd(totalGastos + totalAlimento + totalSanidad)}</strong></Tarjeta>
    {gastos?.length ? <><div className="hidden overflow-x-auto md:block"><table className="w-full text-left"><thead><tr><th>Fecha</th><th>Categoría</th><th>Detalle</th><th>Factura</th><th>Total</th><th></th></tr></thead><tbody>{gastos.map((gasto) => <tr key={gasto.id_gasto} className="border-t"><td className="tabular-nums">{gasto.fecha}</td><td>{gasto.categoria}</td><td>{gasto.descripcion}</td><td>{gasto.num_factura || "—"}</td><td className="tabular-nums">{usd(Number(gasto.monto))}</td><td><ConfirmarBorradoGasto action={borrarGasto} idLote={loteId} idGasto={gasto.id_gasto} /></td></tr>)}</tbody></table></div>
      <div className="grid gap-3 md:hidden">{gastos.map((gasto) => <Tarjeta key={gasto.id_gasto}><h2>{gasto.categoria}</h2><p>{gasto.fecha} · {gasto.descripcion}</p><p>Factura: {gasto.num_factura || "—"}</p><strong className="tabular-nums">{usd(Number(gasto.monto))}</strong><ConfirmarBorradoGasto action={borrarGasto} idLote={loteId} idGasto={gasto.id_gasto} /></Tarjeta>)}</div></> : <EstadoVacio titulo="Sin gastos" detalle="Los gastos del lote aparecerán aquí al registrarlos." />}
  </main>;
}
