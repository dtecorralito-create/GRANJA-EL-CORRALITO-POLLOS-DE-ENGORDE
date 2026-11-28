import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { Aviso, EstadoVacio, Tarjeta } from "@/components/ui";
import { FormularioGasto } from "@/components/gastos/FormularioGasto";
import { ConfirmarBorradoGasto } from "@/components/gastos/ConfirmarBorradoGasto";
import { borrarGasto, guardarGasto } from "./actions";
import { GraficaEgresos } from "@/components/egresos/GraficaEgresos";
import { agruparEgresosPorCategoria } from "@/lib/dgasto-calculos";

const categorias = ["Mano de obra", "Energía eléctrica", "Agua", "Gas / Calefacción", "Cama / Viruta", "Transporte", "Mantenimiento", "Otros"];
const usd = (monto: number) => new Intl.NumberFormat("es-SV", { style: "currency", currency: "USD" }).format(monto);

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
  const egresos = agruparEgresosPorCategoria([
    ...(gastos ?? []).map((fila) => ({ categoria: fila.categoria, monto: Number(fila.monto) })),
    ...(entregas ?? []).map((fila) => ({ categoria: "Alimento", monto: Number(fila.cantidad_lb) * Number(fila.costo_lb ?? 0) })),
    ...(sanidad ?? []).map((fila) => ({ categoria: "Sanidad", monto: Number(fila.monto_usd ?? 0) })),
  ]);
  return <main className="panel space-y-4">
    <p><Link href={`/lotes/${encodeURIComponent(id)}/ventas`}>← Volver a ventas</Link></p>
    {query.error && <Aviso>{query.error}</Aviso>}{query.mensaje && <Aviso tipo="exito">{query.mensaje}</Aviso>}
    <Tarjeta><h1>Gastos del lote</h1><p className="text-sm text-slate-600">El alimento se registra en Bodega y la sanidad en Control › Tratamientos.</p><Link href="/gastos" className="my-3 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-900 no-underline"><span><strong className="block">¿El gasto es de varios lotes?</strong><span className="text-sm">Ej.: pago de un trabajador o una báscula para todos. Regístralo una vez como gasto compartido y se reparte entre los lotes activos.</span></span><span aria-hidden="true" className="text-xl">›</span></Link>
      <FormularioGasto action={guardarGasto} loteId={loteId} fecha={hoyGranja()} categorias={categorias} idOperacion={query.id_operacion ?? crypto.randomUUID()} />
    </Tarjeta>
    <Tarjeta><h2>Egresos por categoría</h2><GraficaEgresos datos={egresos} /></Tarjeta>
    <Tarjeta><h2>Resumen del lote</h2><dl className="grid grid-cols-1 gap-2 sm:grid-cols-3 tabular-nums">
      <div><dt>Gastos registrados</dt><dd>{usd(totalGastos)}</dd></div><div><dt>Alimento consumido</dt><dd>{usd(totalAlimento)}</dd></div><div><dt>Sanidad y tratamientos</dt><dd>{usd(totalSanidad)}</dd></div>
    </dl><strong>Total incluyendo alimento y sanidad: {usd(totalGastos + totalAlimento + totalSanidad)}</strong></Tarjeta>
    {gastos?.length ? <div className="grid min-w-0 gap-3">{gastos.map((gasto) => <Tarjeta key={gasto.id_gasto}><div className="flex min-w-0 flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2>{gasto.categoria}</h2><p className="break-words">{gasto.fecha} · {gasto.descripcion}</p>{gasto.id_gasto_compartido && <Link className="text-sm font-medium text-teal-800 underline" href={`/gastos/${gasto.id_gasto_compartido}`}>Compartido ({(gastos ?? []).filter((fila) => fila.id_gasto_compartido === gasto.id_gasto_compartido).length} lotes)</Link>}</div><strong className="shrink-0 tabular-nums">{usd(Number(gasto.monto))}</strong></div><dl className="mt-3 grid min-w-0 grid-cols-2 gap-2 text-sm sm:grid-cols-3">{gasto.cantidad != null && <div><dt>Cantidad</dt><dd className="tabular-nums">{gasto.cantidad} {gasto.unidad}</dd></div>}{gasto.precio_unit != null && <div><dt>Precio unitario</dt><dd className="tabular-nums">{usd(Number(gasto.precio_unit))}</dd></div>}{gasto.proveedor && <div className="break-words"><dt>Proveedor</dt><dd>{gasto.proveedor}</dd></div>}<div><dt>N.º de factura</dt><dd>{gasto.num_factura || "—"}</dd></div><div><dt>Estado</dt><dd>{gasto.estado}</dd></div>{gasto.obs && <div className="col-span-full break-words"><dt>Observación</dt><dd>{gasto.obs}</dd></div>}</dl><ConfirmarBorradoGasto action={borrarGasto} idLote={loteId} idGasto={gasto.id_gasto} /></Tarjeta>)}</div> : <EstadoVacio titulo="Sin gastos" detalle="Los gastos del lote aparecerán aquí al registrarlos." />}
  </main>;
}
