import Link from "next/link";
import { curvaDeGenetica } from "@/lib/curva-referencia";
import { notFound } from "next/navigation";
import { Tarjeta } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { acumularConsumoReferencia, calcularPlanAlimento, GRAMOS_POR_LIBRA_DALIM, type FilaCurvaDalim } from "@/lib/dalim-calculos";
import { edadLote, hoyGranja } from "@/lib/lotes";

const fmtPeso = (lb: number) => `${lb.toFixed(2)} lb · ${Math.round(lb * GRAMOS_POR_LIBRA_DALIM).toLocaleString("es-SV")} g`;

export default async function ControlAlimentacion({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ objetivo?: string }> }) {
  const { id } = await params;
  const busqueda = await searchParams;
  const { perfil, supabase } = await exigirUsuario();
  const [{ data: lote }, { data: resumen }, { data: referencias }, { data: parametros }, { data: bodega }] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,fecha_ingreso,fecha_cierre,estado,aves_iniciales,genetica,dias_objetivo").eq("id_lote", id).maybeSingle(),
    supabase.from("v_lotes_resumen").select("aves_vivas").eq("id_lote", id).maybeSingle(),
    supabase.from("tabla_referencia").select("genetica,edad_dias,peso_lb,consumo_dia_lb,consumo_acum_lb").order("edad_dias"),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["DIAS_OBJETIVO_DEFAULT", "BULTO_LB"]),
    supabase.from("v_bodega_alimento").select("tipo_alimento,saldo_lb"),
  ]);
  if (!lote) notFound();
  const curva = acumularConsumoReferencia((referencias ?? []) as FilaCurvaDalim[]);
  const hoy = hoyGranja();
  const edad = edadLote(lote.fecha_ingreso, lote.estado === "Cerrado" && lote.fecha_cierre ? lote.fecha_cierre : hoy);
  const objetivoBase = Number(lote.dias_objetivo ?? parametros?.find((p) => p.nombre === "DIAS_OBJETIVO_DEFAULT")?.valor ?? 45);
  const objetivoPedido = Number(busqueda.objetivo);
  const objetivo = Number.isInteger(objetivoPedido) && objetivoPedido >= 20 && objetivoPedido <= 90 ? objetivoPedido : objetivoBase;
  const aves = Number(resumen?.aves_vivas ?? lote.aves_iniciales);
  const bulto = Number(parametros?.find((p) => p.nombre === "BULTO_LB")?.valor ?? 100);
  const curvaLote = curvaDeGenetica(curva, lote.genetica);
  const plan = calcularPlanAlimento(curvaLote, lote.genetica, edad, objetivo, aves, bulto);
  const existeCurva = curvaLote.length > 0;
  const saldoBodega = (bodega ?? []).reduce((suma, fila) => suma + Number(fila.saldo_lb ?? 0), 0);
  return <main className="contenido space-y-5">
    <header className="space-y-2"><h1>Alimentación</h1><p>Día {edad} · {aves.toLocaleString("es-SV")} aves vivas</p></header>
    {!existeCurva && <div role="alert" className="tarjeta border-amber-400"><p>No hay curva de referencia cargada. La recomendación no está disponible para esta genética.</p>{perfil.rol === "admin" && <Link className="enlace-secundario" href="/referencia">Editar tabla de referencia</Link>}</div>}
    {existeCurva && <>
      <section className="grid gap-3 sm:grid-cols-2">
        <Tarjeta><h2>Dar hoy</h2><p className="tabular-nums text-2xl font-semibold">{plan.hoy ? `${(plan.hoy.consumoAveLb * GRAMOS_POR_LIBRA_DALIM).toFixed(1)} g/ave` : "Sin dato para hoy"}</p><p className="tabular-nums">{plan.hoy ? fmtPeso(plan.hoy.totalLb) : "—"} · {plan.hoy ? `${(plan.hoy.totalLb / bulto).toFixed(2)} bultos` : "—"}</p></Tarjeta>
        <Tarjeta><h2>Hasta el sacrificio · día {objetivo}</h2><p className="tabular-nums text-2xl font-semibold">{fmtPeso(plan.faltanteLb)}</p><p className="tabular-nums">{plan.faltanteBultos.toFixed(2)} bultos</p></Tarjeta>
        <Tarjeta><h2>Peso esperado hoy</h2><p className="tabular-nums text-xl font-semibold">{plan.pesoHoyLb == null ? "Sin dato" : fmtPeso(plan.pesoHoyLb)}</p></Tarjeta>
        <Tarjeta><h2>Libras esperadas al sacrificio</h2><p className="tabular-nums text-xl font-semibold">{plan.pesoSacrificioLb == null ? "Sin dato" : `${(plan.librasEsperadasSacrificio).toFixed(2)} lb`}</p><p>{plan.pesoSacrificioLb == null ? "" : `${fmtPeso(plan.pesoSacrificioLb)} por ave × ${aves} aves`}</p></Tarjeta>
      </section>
      <Tarjeta><form method="get" className="flex flex-wrap items-end gap-3"><label className="grid gap-1">¿Y si los saco en N días?<input aria-label="Días objetivo simulados" name="objetivo" type="number" inputMode="numeric" min="20" max="90" defaultValue={objetivo} className="min-h-12 rounded-md border px-3 text-base" /></label><button className="boton boton-secundario min-h-12" type="submit">Simular</button><p>El lote tiene configurados {objetivoBase} días.</p></form></Tarjeta>
      <Tarjeta><div className="flex flex-wrap items-baseline justify-between gap-2"><h2>Tabla de referencia · {lote.genetica}</h2><p>Saldo de bodega: {saldoBodega.toFixed(2)} lb (informativo)</p></div><p className="text-sm text-gray-600 md:hidden">Desliza la tabla hacia los lados para ver todas las columnas.</p><div className="overflow-x-auto"><table className="tabla-fija w-full min-w-[640px] text-left"><thead><tr><th>Día</th><th>Peso esperado</th><th>Consumo g/ave/día</th><th>Acumulado</th><th>Consumo galpón</th></tr></thead><tbody>{plan.tabla.map((fila) => {
        const ref = fila.referencia;
        return <tr key={fila.dia} aria-current={fila.dia === edad ? "date" : undefined} className={fila.dia === edad ? "bg-emerald-100 font-semibold" : undefined}><td>{fila.dia}{fila.dia === edad ? " · HOY" : ""}</td><td>{ref?.peso_lb == null ? "—" : fmtPeso(ref.peso_lb)}</td><td>{ref?.consumo_dia_lb == null ? "—" : (ref.consumo_dia_lb * GRAMOS_POR_LIBRA_DALIM).toFixed(1)}</td><td>{ref?.consumo_acum_lb == null ? "—" : fmtPeso(ref.consumo_acum_lb)}</td><td>{fmtPeso(fila.totalLb)}</td></tr>;
      })}</tbody></table></div></Tarjeta>
    </>}
    {perfil.rol === "admin" && <Link className="enlace-secundario" href="/referencia">Editar tabla de referencia</Link>}
  </main>;
}
