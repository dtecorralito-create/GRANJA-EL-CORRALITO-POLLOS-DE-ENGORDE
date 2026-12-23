import { curvaDeGenetica } from "@/lib/curva-referencia";
import { notFound } from "next/navigation";
import { CalendarDays, ClipboardList, Drumstick, Scale } from "lucide-react";
import { exigirUsuario } from "@/lib/auth";
import { costoPollitoPorAve, hoyGranja, PARAMETROS_ETAPA } from "@/lib/lotes";
import { datosEtapa, GRAMOS_POR_LIBRA, parametrosEtapaDesdeFilas, prepararBajasSemanales, prepararConsumoSemanal, porcentaje } from "@/lib/ficha-lote";
import { GraficaConsumo, GraficaCrecimiento } from "@/components/ficha/GraficasFicha";
import { calcularDkpis } from "@/lib/dkpi-calculos";
import { cargarDatosLotes } from "@/lib/cargar-lotes";
import { resumirLote } from "@/lib/resumen-lote";
import { datosAlimentoPeso, GrupoDatos } from "@/components/TarjetaLote";
import { BotonRegistrar } from "@/components/layout/BotonRegistrar";
import type { Lote } from "@/lib/lotes";
import { alimentoFaltantePorAve, calcularCostoLibra, costoPromedioAlimento, librasVivasVendidas } from "@/lib/costo-libra";
import { TarjetaScore } from "@/components/kpis/PanelKpis";

const fechaCorta = (fecha: string) => new Date(`${fecha}T12:00:00Z`).toLocaleDateString("es-SV", { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric" });
const numero = (valor: number) => valor.toLocaleString("es-SV", { maximumFractionDigits: 1 });

function TarjetaMetrica({ titulo, valor, detalle, icono: Icon, tono = "teal" }: { titulo: string; valor: React.ReactNode; detalle: React.ReactNode; icono: typeof Drumstick; tono?: "teal" | "amber" | "blue" }) {
  const tonos = { teal: "bg-teal-50 text-teal-700", amber: "bg-amber-50 text-amber-700", blue: "bg-blue-50 text-blue-700" };
  return <section className="tarjeta min-w-0 p-4 sm:p-5"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm font-medium text-slate-600">{titulo}</p><div className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 tabular-nums">{valor}</div></div><span className={`rounded-xl p-2.5 ${tonos[tono]}`}><Icon size={20}/></span></div><div className="mt-3 text-sm text-slate-600">{detalle}</div></section>;
}

export default async function FichaLote({ params }: { params: Promise<{ id: string }> }) {
  const { id: rutaId } = await params;
  const id = decodeURIComponent(rutaId);
  const { supabase, perfil } = await exigirUsuario();
  const admin = perfil.rol === "admin";
  const hoy = hoyGranja();
  const [{ data: lote }, { data: resumen }, { data: bajas }, { data: pesos }, { data: referencias }, { data: diarios }, { data: parametros }] = await Promise.all([
    admin
      ? supabase.from("v_lotes").select("id_lote,fecha_ingreso,fecha_cierre,estado,aves_iniciales,dias_objetivo,genetica,galpon,area_m2,peso_inicial_lb,costo_pollito_total").eq("id_lote", id).maybeSingle()
      : supabase.from("v_lotes").select("id_lote,fecha_ingreso,fecha_cierre,estado,aves_iniciales,dias_objetivo,genetica,galpon,area_m2,peso_inicial_lb").eq("id_lote", id).maybeSingle(),
    supabase.from("v_lotes_resumen").select("bajas,vendidas,aves_vivas").eq("id_lote", id).maybeSingle(),
    supabase.from("bajas").select("fecha").eq("id_lote", id),
    supabase.from("control_peso").select("edad_dias,peso_prom_lb").eq("id_lote", id).order("edad_dias"),
    supabase.from("tabla_referencia").select("genetica,edad_dias,peso_lb,consumo_dia_lb").order("edad_dias"),
    supabase.from("registro_diario").select("fecha,consumo_alimento_lb").eq("id_lote", id).gte("fecha", hoyISOdesdeSieteDias(hoy)),
    supabase.from("parametros").select("nombre,valor"),
  ]);
  if (!lote) notFound();
  const [{ data: entregasScore }, { data: ventasScore }, { data: individualesScore }, { data: gastosScore }, { data: sanidadScore }, { datos: datosLote, fallo: falloLote }] = await Promise.all([
    supabase.from("v_entregas_alimento").select("cantidad_lb,costo_lb").eq("id_lote", id),
    admin ? supabase.from("v_ventas_admin").select("fecha,aves_vendidas,peso_pesado_lb,peso_vivo_ref_lb,peso_vivo_real,ingreso_usd,precio_usd_lb").eq("id_lote", id).eq("estado_venta", "Autorizada") : supabase.from("v_ventas_op").select("aves_vendidas").eq("id_lote", id).eq("estado_venta", "Autorizada"),
    supabase.from("pesaje_individual").select("peso_vivo_lb").eq("id_lote", id).eq("es_outlier", false),
    admin ? supabase.from("gastos_lote").select("categoria,monto").eq("id_lote", id) : Promise.resolve({ data: [] }),
    admin ? supabase.from("v_sanidad_admin").select("monto_usd").eq("id_lote", id) : Promise.resolve({ data: [] }),
    cargarDatosLotes(supabase, [id], admin),
  ]);

  const conteoBajas = Number(resumen?.bajas ?? (bajas ?? []).length);
  const avesVivas = Number(resumen?.aves_vivas ?? Math.max(0, Number(lote.aves_iniciales) - conteoBajas - Number(resumen?.vendidas ?? 0)));
  const porcentajeVivas = porcentaje(avesVivas, Number(lote.aves_iniciales));
  const mortalidadPct = porcentaje(conteoBajas, Number(lote.aves_iniciales));
  const hoy24h = new Date(`${hoy}T12:00:00Z`).getTime() - 86400000;
  const bajas24 = (bajas ?? []).filter((baja) => new Date(`${baja.fecha}T12:00:00Z`).getTime() >= hoy24h).length;
  const fechaFin = lote.estado === "Cerrado" && lote.fecha_cierre ? lote.fecha_cierre : hoy;
  const diasObjetivo = Number(lote.dias_objetivo ?? PARAMETROS_ETAPA.diasObjetivoDefault);
  const etapa = datosEtapa(lote.fecha_ingreso, fechaFin, diasObjetivo, parametrosEtapaDesdeFilas(parametros ?? []));
  const fechaSacrificio = new Date(`${lote.fecha_ingreso}T12:00:00Z`);
  fechaSacrificio.setUTCDate(fechaSacrificio.getUTCDate() + diasObjetivo - 1);
  const curvaLote = curvaDeGenetica(referencias ?? [], lote.genetica);
  const mapaCobb = new Map(curvaLote.map((fila) => [Number(fila.edad_dias), Number(fila.peso_lb) * GRAMOS_POR_LIBRA]));
  const edades = new Set([...(pesos ?? []).map((fila) => Number(fila.edad_dias)), ...curvaLote.map((fila) => Number(fila.edad_dias))]);
  const pesoReal = new Map((pesos ?? []).map((fila) => [Number(fila.edad_dias), Number(fila.peso_prom_lb) * GRAMOS_POR_LIBRA]));
  const graficaPeso = [...edades].sort((a, b) => a - b).map((edad) => ({ edad, real: pesoReal.get(edad) ?? null, cobb: mapaCobb.get(edad) ?? null }));
  const consumo = prepararConsumoSemanal(diarios ?? [], hoy);
  const bajasSemana = prepararBajasSemanales(bajas ?? [], hoy);
  const graficaConsumo = consumo.map((fila, indice) => ({ ...fila, bajas: bajasSemana[indice]?.bajas ?? 0 }));
  const ventasScoreKpi = (ventasScore ?? []).map((v) => {
    const r = v as { fecha?: string; aves_vendidas: number; peso_pesado_lb?: number | null; peso_vivo_ref_lb?: number | null; peso_vivo_real?: boolean; ingreso_usd?: number; precio_usd_lb?: number };
    return { fecha: r.fecha ?? hoy, aves: Number(r.aves_vendidas), pesoClienteLb: Number(r.peso_pesado_lb ?? 0), pesoVivoLb: r.peso_vivo_ref_lb == null ? null : Number(r.peso_vivo_ref_lb), real: Boolean(r.peso_vivo_real), ingreso: Number(r.ingreso_usd ?? 0), precioLb: Number(r.precio_usd_lb ?? 0) };
  });
  const datosScore = calcularDkpis({
    avesIniciales: Number(lote.aves_iniciales), bajas: conteoBajas, cerrado: lote.estado === "Cerrado", avesVivas,
    ventas: ventasScoreKpi, pesoInicial: Number(lote.peso_inicial_lb ?? 0),
    pesos: (pesos ?? []).map((x) => ({ fecha: "", edad: Number(x.edad_dias), peso: Number(x.peso_prom_lb), esperado: null })),
    alimentoLb: (entregasScore ?? []).reduce((s, x) => s + Number(x.cantidad_lb), 0),
    costoPollitos: admin ? Number((lote as typeof lote & { costo_pollito_total?: number }).costo_pollito_total ?? 0) : 0,
    costoAlimento: admin ? (entregasScore ?? []).reduce((s, x) => s + Number(x.costo_lb ?? 0) * Number(x.cantidad_lb), 0) : 0,
    costoSanidad: admin ? (sanidadScore ?? []).reduce((s, x) => s + Number(x.monto_usd ?? 0), 0) : 0,
    gastos: admin ? (gastosScore ?? []).map((x) => ({ categoria: x.categoria ?? "Otros", monto: Number(x.monto) })) : [],
    avesPorPesajeLb: (individualesScore ?? []).map((x) => Number(x.peso_vivo_lb)), dias: Math.max(1, etapa.dia), edad: etapa.dia,
    areaM2: Number(lote.area_m2 ?? 0), bajasSerie: (bajas ?? []).map((x) => ({ fecha: x.fecha, aves: 1 })), parametros: Object.fromEntries((parametros ?? []).map((x) => [x.nombre, Number(x.valor)])),
  });
  if (!admin) datosScore.score.detalle = datosScore.score.detalle.filter((x) => !["RENT", "COSTO_LB", "MARGEN_LB", "PCT_ALI"].includes(x.clave));
  // Inversión y costo por libra (solo admin): hasta hoy y proyectado al día objetivo.
  const costoPollitosLote = Number((lote as typeof lote & { costo_pollito_total?: number }).costo_pollito_total ?? 0);
  const ultimoPeso = (pesos ?? []).length ? Number((pesos ?? [])[(pesos ?? []).length - 1].peso_prom_lb) : null;
  const pesoSacrificio = curvaLote.find((fila) => Number(fila.edad_dias) === diasObjetivo)?.peso_lb ?? curvaLote[curvaLote.length - 1]?.peso_lb ?? null;
  const costoLibra = admin ? calcularCostoLibra({
    costoPollitos: costoPollitosLote,
    costoAlimento: (entregasScore ?? []).reduce((s, x) => s + Number(x.costo_lb ?? 0) * Number(x.cantidad_lb), 0),
    costoGastos: (gastosScore ?? []).reduce((s, x) => s + Number(x.monto ?? 0), 0),
    costoSanidad: (sanidadScore ?? []).reduce((s, x) => s + Number(x.monto_usd ?? 0), 0),
    avesVivas,
    pesoActualLb: ultimoPeso,
    pesoSacrificioLb: pesoSacrificio == null ? null : Number(pesoSacrificio),
    alimentoFaltanteLbPorAve: alimentoFaltantePorAve(curvaLote.map((fila) => ({ edad_dias: Number(fila.edad_dias), consumo_dia_lb: Number((fila as { consumo_dia_lb?: number | null }).consumo_dia_lb ?? 0) })), etapa.dia, diasObjetivo),
    costoAlimentoLb: costoPromedioAlimento((entregasScore ?? []).map((x) => ({ cantidad_lb: Number(x.cantidad_lb), costo_lb: x.costo_lb == null ? null : Number(x.costo_lb) }))),
    librasVendidasLb: librasVivasVendidas((ventasScore ?? []) as { peso_pesado_lb?: number | null; peso_vivo_ref_lb?: number | null }[]),
    avesVendidas: (ventasScore ?? []).reduce((s, v) => s + Number(v.aves_vendidas ?? 0), 0),
  }) : null;
  const cerrado = lote.estado === "Cerrado";
  const resumenLote = resumirLote(lote as unknown as Lote, hoy, datosLote, parametrosEtapaDesdeFilas(parametros ?? []));
  const usd = (valor: number | null) => (valor == null ? "—" : `$${valor.toLocaleString("es-SV", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
  const lb = (valor: number | null) => (valor == null ? "—" : `${valor.toLocaleString("es-SV", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} lb`);

  return <main className="space-y-5 p-4 sm:p-6">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <TarjetaMetrica titulo="Aves vivas" valor={<>{avesVivas.toLocaleString("es-SV")} <span className="text-base font-normal text-slate-500">/ {Number(lote.aves_iniciales).toLocaleString("es-SV")}</span></>} detalle={<><span className="rounded-full bg-emerald-50 px-2 py-1 font-medium text-emerald-800 tabular-nums">{numero(porcentajeVivas)}%</span><span className="ml-2">· Densidad: <b className="tabular-nums">{lote.area_m2 ? `${numero(avesVivas / Number(lote.area_m2))} aves/m²` : "Sin área definida"}</b></span></>} icono={Drumstick}/>
      <TarjetaMetrica titulo="Mortalidad / bajas" valor={conteoBajas.toLocaleString("es-SV")} detalle={<><span className="rounded-full bg-amber-50 px-2 py-1 font-medium text-amber-800 tabular-nums">{numero(mortalidadPct)}%</span><span className="ml-2">· {bajas24 ? `${bajas24} en las últimas 24 h` : "Sin bajas en las últimas 24 h"}</span></>} icono={ClipboardList} tono="amber"/>
      <section className="tarjeta min-w-0 p-4 sm:p-5"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-slate-600">Etapa y progreso</p><p className="mt-2 text-xl font-semibold tabular-nums">Día {etapa.dia} <span className="text-sm font-normal text-slate-500">de {etapa.diasObjetivo}</span></p></div><Scale className="text-indigo-700" size={21}/></div><p className="mt-1 text-sm font-medium text-indigo-800">{etapa.etapa} · faltan {etapa.faltan} días</p><div className="relative mt-4 flex h-3 overflow-visible rounded-full bg-slate-100" aria-label={`Progreso ${numero(etapa.avance)} por ciento`}>{etapa.tramos.map((tramo, i) => <span key={tramo.etapa} className={`h-full ${["bg-sky-300", "bg-indigo-300", "bg-violet-300", "bg-amber-300"][i]}`} style={{ width: `${tramo.ancho}%` }} />)}<span className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-indigo-700 shadow" style={{ left: `${etapa.avance}%` }}/></div><div className="mt-2 flex justify-between text-[10px] text-slate-500"><span>Preinicial</span><span>Inicial</span><span>Engorde</span><span>Finalizador</span></div><p className="mt-2 text-xs text-slate-600">{etapa.siguiente ? `Pasa a ${etapa.siguiente.etapa} en ${etapa.siguiente.enDias} días` : "Etapa final del ciclo"}</p></section>
      <TarjetaMetrica titulo="Ubicación y fechas" valor={<span className="text-xl">{lote.galpon || "Galpón sin asignar"}</span>} detalle={<span className="grid gap-1"><span className="inline-flex items-center gap-1.5"><CalendarDays size={14}/>Ingreso: {fechaCorta(lote.fecha_ingreso)}</span><span className="inline-flex items-center gap-1.5"><CalendarDays size={14}/>Sacrificio estimado: {fechaCorta(fechaSacrificio.toISOString().slice(0, 10))}</span></span>} icono={CalendarDays} tono="blue"/>
    </div>
    {falloLote ? <p role="alert" className="aviso aviso-error">No se pudieron cargar las ventas y el alimento de este lote.</p> : <section className="tarjeta grid gap-4 lg:grid-cols-2 lg:gap-8">
      <GrupoDatos titulo="Aves" datos={[["Vendidas", resumenLote.vendidas.toLocaleString("es-SV")], ["Viabilidad", `${numero(resumenLote.viabilidadPct)} %`, "de las iniciales"], ["Bajas", conteoBajas.toLocaleString("es-SV")]]} />
      <GrupoDatos titulo="Alimento y peso" datos={datosAlimentoPeso(resumenLote, cerrado)} />
    </section>}
    {costoLibra && <section className="tarjeta p-4 sm:p-5">
      <h2 className="text-base font-semibold text-gray-900">Inversión y costo por libra</h2>
      {resumenLote.dinero && !falloLote && <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-gray-50 p-3"><p className="text-sm text-gray-700">Ingresos</p><p className="text-2xl font-bold tabular-nums text-gray-900">{usd(resumenLote.dinero.ingresos)}</p><p className="text-xs text-gray-600">Ventas e ingresos extra autorizados</p></div>
        <div className="rounded-xl bg-gray-50 p-3"><p className="text-sm text-gray-700">Balance</p><p className="text-2xl font-bold tabular-nums text-gray-900">{resumenLote.dinero.balance < 0 ? "−" : ""}{usd(Math.abs(resumenLote.dinero.balance))}</p><p className="text-xs text-gray-600">Ingresos menos lo invertido</p></div>
        <div className="rounded-xl bg-gray-50 p-3"><p className="text-sm text-gray-700">Por cobrar</p><p className="text-2xl font-bold tabular-nums text-gray-900">{usd(resumenLote.dinero.porCobrar)}</p><p className="text-xs text-gray-600">Saldo pendiente</p></div>
      </div>}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-gray-50 p-3"><p className="text-sm text-gray-700">Invertido hasta hoy</p><p className="text-2xl font-bold tabular-nums text-gray-900">{usd(costoLibra.invertido)}</p><p className="text-xs text-gray-600">Pollitos {usd(costoPollitosLote)} · {usd(costoPollitoPorAve(costoPollitosLote, Number(lote.aves_iniciales)))} por pollito</p></div>
        <div className="rounded-xl bg-gray-50 p-3"><p className="text-sm text-gray-700">Costo por libra hasta hoy</p><p className="text-2xl font-bold tabular-nums text-gray-900">{usd(costoLibra.costoLbHoy)}</p><p className="text-xs text-gray-600">{costoLibra.librasHoy == null ? "Registra un control de peso" : `Sobre ${lb(costoLibra.librasHoy)} en pie`}</p></div>
        <div className="rounded-xl bg-emerald-50 p-3"><p className="text-sm font-medium text-emerald-900">Costo por libra al cierre (proyección)</p><p className="text-2xl font-bold tabular-nums text-emerald-900">{usd(costoLibra.costoLbCierre)}</p><p className="text-xs text-emerald-900">{costoLibra.costoLbCierre == null ? "Registra una compra de alimento para conocer su costo" : `${usd(costoLibra.invertidoCierre)} ÷ ${lb(costoLibra.librasCierre)} esperadas el día ${diasObjetivo} (incluye ${lb(costoLibra.alimentoFaltanteLb)} de alimento que falta)`}</p></div>
      </div>
    </section>}
    <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2"><GraficaCrecimiento datos={graficaPeso}/><GraficaConsumo datos={graficaConsumo}/></div>
    {!cerrado && <div className="flex max-w-md"><BotonRegistrar lote={id} /></div>}
    <div className="max-w-md"><TarjetaScore score={datosScore.score} compacto/></div>
  </main>;
}

function hoyISOdesdeSieteDias(hoy: string) {
  const [anio, mes, dia] = hoy.split("-").map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia - 6)).toISOString().slice(0, 10);
}
