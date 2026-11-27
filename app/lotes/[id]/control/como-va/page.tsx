import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { edadOperacion, referencia } from "@/lib/operacion-diaria";
import { calcularComoVa } from "@/lib/como-va-calculos";
import { IndicadoresComoVa } from "@/components/como-va/IndicadoresComoVa";
import { EstadoVacio, Tarjeta } from "@/components/ui";

export default async function PaginaComoVa({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id); const { supabase } = await exigirUsuario();
  const [loteRes, resumenRes, bajasRes, controlesRes, diarioRes, entregasRes, curvaRes, parametrosRes] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,fecha_ingreso,fecha_cierre,estado,genetica,aves_iniciales,peso_inicial_lb,dias_objetivo").eq("id_lote", id).maybeSingle(),
    supabase.from("v_lotes_resumen").select("aves_vivas,bajas").eq("id_lote", id).maybeSingle(),
    supabase.from("bajas").select("fecha").eq("id_lote", id),
    supabase.from("control_peso").select("fecha,edad_dias,peso_prom_lb").eq("id_lote", id).order("fecha"),
    supabase.from("registro_diario").select("fecha,consumo_alimento_lb").eq("id_lote", id).order("fecha", { ascending: false }).limit(500),
    supabase.from("v_entregas_alimento").select("fecha,cantidad_lb").eq("id_lote", id),
    supabase.from("tabla_referencia").select("genetica,edad_dias,peso_lb,consumo_dia_lb,consumo_acum_lb").order("edad_dias"),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["EDAD_INGRESO_DIAS", "PESO_OBJETIVO_LB", "MORT_VERDE", "MORT_ROJO", "ICA_VERDE", "ICA_ROJO", "GDP_VERDE", "GDP_ROJO", "PESO_DESV_VERDE", "PESO_DESV_ROJO", "CONSUMO_DESV_VERDE", "CONSUMO_DESV_ROJO"]),
  ]);
  const lote = loteRes.data; if (!lote) notFound();
  const parametros = Object.fromEntries((parametrosRes.data ?? []).map((r) => [r.nombre, Number(r.valor)]));
  const hoy = lote.estado === "Cerrado" && lote.fecha_cierre ? lote.fecha_cierre : hoyGranja();
  const edadIngreso = parametros.EDAD_INGRESO_DIAS ?? 1;
  const edad = edadOperacion(lote.fecha_ingreso, hoy, edadIngreso);
  const controles = controlesRes.data ?? [];
  const ultimo = controles[controles.length - 1]; const previo = controles.length > 1 ? controles[controles.length - 2] : null;
  const edadPeso = ultimo ? edadOperacion(lote.fecha_ingreso, ultimo.fecha, edadIngreso) : edad;
  const curva = curvaRes.data ?? [];
  const pesoEsperado = referencia(curva, lote.genetica, edadPeso);
  const vivos = Number(resumenRes.data?.aves_vivas ?? 0);
  const alimentoEntregado = (entregasRes.data ?? []).reduce((s, r) => s + Number(r.cantidad_lb), 0);
  const alimentoDiario = (diarioRes.data ?? []).reduce((s, r) => s + Number(r.consumo_alimento_lb ?? 0), 0);
  const biomasaLb = vivos * Number(ultimo?.peso_prom_lb ?? lote.peso_inicial_lb ?? 0);
  const registros = diarioRes.data ?? []; const ultimoConsumo = registros.find((r) => Number(r.consumo_alimento_lb) > 0);
  const edadConsumo = ultimoConsumo ? edadOperacion(lote.fecha_ingreso, ultimoConsumo.fecha, edadIngreso) : edad;
  const consumoEsperadoLb = referencia(curva, lote.genetica, edadConsumo, "consumo_dia_lb");
  const fechaPrev = previo?.fecha ?? lote.fecha_ingreso;
  const diasEntrePesos = ultimo ? Math.max(1, edadOperacion(fechaPrev, ultimo.fecha, 0)) : 0;
  const gdpEsperado = ultimo && diasEntrePesos > 0 ? (referencia(curva, lote.genetica, edadPeso) - referencia(curva, lote.genetica, Math.max(0, edadPeso - diasEntrePesos))) / diasEntrePesos : null;
  const resultado = calcularComoVa({ avesIniciales: Number(lote.aves_iniciales), avesVivas: vivos, mortalidad: Number(resumenRes.data?.bajas ?? (bajasRes.data ?? []).length), edad, pesoInicial: Number(lote.peso_inicial_lb ?? 0), pesoActual: ultimo ? Number(ultimo.peso_prom_lb) : null, pesoEsperado: ultimo ? pesoEsperado : null, edadPeso, pesoPrevio: previo ? Number(previo.peso_prom_lb) : null, diasEntrePesos, alimentoLb: alimentoEntregado || alimentoDiario, biomasaLb, consumoRecienteLb: ultimoConsumo ? Number(ultimoConsumo.consumo_alimento_lb) : null, avesConsumo: vivos, consumoEsperadoLb, gdpEsperado, pesoObjetivoLb: parametros.PESO_OBJETIVO_LB ?? 6, parametros });
  return <main className="panel mx-auto w-full max-w-6xl space-y-4 px-4 py-5">
    <header><h1 className="text-2xl font-semibold">Cómo va el lote</h1><p className="mt-1 text-sm text-slate-600">{id} · Día {edad} · {vivos.toLocaleString("es-EC")} aves vivas</p></header>
    <section role="status" className={`rounded-xl border p-4 ${resultado.estado === "rojo" ? "border-rose-200 bg-rose-50 text-rose-900" : resultado.estado === "amarillo" ? "border-amber-200 bg-amber-50 text-amber-900" : resultado.estado === "verde" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-slate-200 bg-white/75 text-slate-800"}`}><h2 className="text-lg font-semibold">{resultado.diagnostico}</h2><p className="mt-1 text-sm">Indicadores productivos del lote al día de hoy.</p>{resultado.recomendaciones.length > 0 && <div className="mt-3"><h3 className="font-medium">Qué revisar ahora</h3><ul className="list-inside list-disc text-sm">{resultado.recomendaciones.map((texto) => <li key={texto}>{texto}</li>)}</ul></div>}</section>
    {!controles.length && !registros.length ? <EstadoVacio titulo="Faltan registros para el diagnóstico" detalle="Registra bajas, alimento diario y controles de peso para ver los indicadores."/> : <Tarjeta><IndicadoresComoVa indicadores={resultado.indicadores}/></Tarjeta>}
  </main>;
}

