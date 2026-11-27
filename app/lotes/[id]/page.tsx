import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ClipboardList, Drumstick, Package, Scale, ShoppingCart, Warehouse } from "lucide-react";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja, PARAMETROS_ETAPA } from "@/lib/lotes";
import { datosEtapa, GRAMOS_POR_LIBRA, parametrosEtapaDesdeFilas, prepararBajasSemanales, prepararConsumoSemanal, porcentaje } from "@/lib/ficha-lote";
import { GraficaConsumo, GraficaCrecimiento } from "@/components/ficha/GraficasFicha";

const fechaCorta = (fecha: string) => new Date(`${fecha}T12:00:00Z`).toLocaleDateString("es-EC", { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric" });
const numero = (valor: number) => valor.toLocaleString("es-EC", { maximumFractionDigits: 1 });

function TarjetaMetrica({ titulo, valor, detalle, icono: Icon, tono = "teal" }: { titulo: string; valor: React.ReactNode; detalle: React.ReactNode; icono: typeof Drumstick; tono?: "teal" | "amber" | "blue" }) {
  const tonos = { teal: "bg-teal-50 text-teal-700", amber: "bg-amber-50 text-amber-700", blue: "bg-blue-50 text-blue-700" };
  return <section className="tarjeta min-w-0 p-4 sm:p-5"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm font-medium text-slate-600">{titulo}</p><div className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 tabular-nums">{valor}</div></div><span className={`rounded-xl p-2.5 ${tonos[tono]}`}><Icon size={20}/></span></div><div className="mt-3 text-sm text-slate-600">{detalle}</div></section>;
}

export default async function FichaLote({ params }: { params: Promise<{ id: string }> }) {
  const { id: rutaId } = await params;
  const id = decodeURIComponent(rutaId);
  const { supabase } = await exigirUsuario();
  const hoy = hoyGranja();
  const [{ data: lote }, { data: resumen }, { data: bajas }, { data: pesos }, { data: referencias }, { data: diarios }, { data: parametros }] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,fecha_ingreso,fecha_cierre,estado,aves_iniciales,dias_objetivo,genetica,galpon,area_m2").eq("id_lote", id).maybeSingle(),
    supabase.from("v_lotes_resumen").select("bajas,vendidas,aves_vivas").eq("id_lote", id).maybeSingle(),
    supabase.from("bajas").select("fecha,num_ave").eq("id_lote", id),
    supabase.from("control_peso").select("edad_dias,peso_prom_lb").eq("id_lote", id).order("edad_dias"),
    supabase.from("tabla_referencia").select("edad_dias,peso_lb").eq("genetica", "Cobb 500").order("edad_dias"),
    supabase.from("registro_diario").select("fecha,consumo_alimento_lb").eq("id_lote", id).gte("fecha", hoyISOdesdeSieteDias(hoy)),
    supabase.from("parametros").select("nombre,valor"),
  ]);
  if (!lote) notFound();

  const conteoBajas = Number(resumen?.bajas ?? (bajas ?? []).reduce((suma, baja) => suma + Number(baja.num_ave ?? 1), 0));
  const avesVivas = Number(resumen?.aves_vivas ?? Math.max(0, Number(lote.aves_iniciales) - conteoBajas - Number(resumen?.vendidas ?? 0)));
  const porcentajeVivas = porcentaje(avesVivas, Number(lote.aves_iniciales));
  const mortalidadPct = porcentaje(conteoBajas, Number(lote.aves_iniciales));
  const hoy24h = new Date(`${hoy}T12:00:00Z`).getTime() - 86400000;
  const bajas24 = (bajas ?? []).filter((baja) => new Date(`${baja.fecha}T12:00:00Z`).getTime() >= hoy24h).reduce((suma, baja) => suma + Number(baja.num_ave ?? 1), 0);
  const fechaFin = lote.estado === "Cerrado" && lote.fecha_cierre ? lote.fecha_cierre : hoy;
  const diasObjetivo = Number(lote.dias_objetivo ?? PARAMETROS_ETAPA.diasObjetivoDefault);
  const etapa = datosEtapa(lote.fecha_ingreso, fechaFin, diasObjetivo, parametrosEtapaDesdeFilas(parametros ?? []));
  const fechaSacrificio = new Date(`${lote.fecha_ingreso}T12:00:00Z`);
  fechaSacrificio.setUTCDate(fechaSacrificio.getUTCDate() + diasObjetivo - 1);
  const mapaCobb = new Map((referencias ?? []).map((fila) => [Number(fila.edad_dias), Number(fila.peso_lb) * GRAMOS_POR_LIBRA]));
  const edades = new Set([...(pesos ?? []).map((fila) => Number(fila.edad_dias)), ...(referencias ?? []).map((fila) => Number(fila.edad_dias))]);
  const pesoReal = new Map((pesos ?? []).map((fila) => [Number(fila.edad_dias), Number(fila.peso_prom_lb) * GRAMOS_POR_LIBRA]));
  const graficaPeso = [...edades].sort((a, b) => a - b).map((edad) => ({ edad, real: pesoReal.get(edad) ?? null, cobb: mapaCobb.get(edad) ?? null }));
  const consumo = prepararConsumoSemanal(diarios ?? [], hoy);
  const bajasSemana = prepararBajasSemanales(bajas ?? [], hoy);
  const graficaConsumo = consumo.map((fila, indice) => ({ ...fila, bajas: bajasSemana[indice]?.bajas ?? 0 }));
  const base = `/lotes/${encodeURIComponent(id)}`;

  return <main className="space-y-5 p-4 sm:p-6">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <TarjetaMetrica titulo="Aves vivas" valor={<>{avesVivas.toLocaleString("es-EC")} <span className="text-base font-normal text-slate-500">/ {Number(lote.aves_iniciales).toLocaleString("es-EC")}</span></>} detalle={<><span className="rounded-full bg-emerald-50 px-2 py-1 font-medium text-emerald-800 tabular-nums">{numero(porcentajeVivas)}%</span><span className="ml-2">· Densidad: <b className="tabular-nums">{lote.area_m2 ? `${numero(avesVivas / Number(lote.area_m2))} aves/m²` : "Sin área definida"}</b></span></>} icono={Drumstick}/>
      <TarjetaMetrica titulo="Mortalidad / bajas" valor={conteoBajas.toLocaleString("es-EC")} detalle={<><span className="rounded-full bg-amber-50 px-2 py-1 font-medium text-amber-800 tabular-nums">{numero(mortalidadPct)}%</span><span className="ml-2">· {bajas24 ? `${bajas24} en las últimas 24 h` : "Sin bajas en las últimas 24 h"}</span></>} icono={ClipboardList} tono="amber"/>
      <section className="tarjeta min-w-0 p-4 sm:p-5"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-slate-600">Etapa y progreso</p><p className="mt-2 text-xl font-semibold tabular-nums">Día {etapa.dia} <span className="text-sm font-normal text-slate-500">de {etapa.diasObjetivo}</span></p></div><Scale className="text-indigo-700" size={21}/></div><p className="mt-1 text-sm font-medium text-indigo-800">{etapa.etapa} · faltan {etapa.faltan} días</p><div className="relative mt-4 flex h-3 overflow-visible rounded-full bg-slate-100" aria-label={`Progreso ${numero(etapa.avance)} por ciento`}>{etapa.tramos.map((tramo, i) => <span key={tramo.etapa} className={`h-full ${["bg-sky-300", "bg-indigo-300", "bg-violet-300", "bg-amber-300"][i]}`} style={{ width: `${tramo.ancho}%` }} />)}<span className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-indigo-700 shadow" style={{ left: `${etapa.avance}%` }}/></div><div className="mt-2 flex justify-between text-[10px] text-slate-500"><span>Preinicial</span><span>Inicial</span><span>Engorde</span><span>Finalizador</span></div><p className="mt-2 text-xs text-slate-600">{etapa.siguiente ? `Pasa a ${etapa.siguiente.etapa} en ${etapa.siguiente.enDias} días` : "Etapa final del ciclo"}</p></section>
      <TarjetaMetrica titulo="Ubicación y fechas" valor={<span className="text-xl">{lote.galpon || "Galpón sin asignar"}</span>} detalle={<span className="grid gap-1"><span className="inline-flex items-center gap-1.5"><CalendarDays size={14}/>Ingreso: {fechaCorta(lote.fecha_ingreso)}</span><span className="inline-flex items-center gap-1.5"><CalendarDays size={14}/>Sacrificio estimado: {fechaCorta(fechaSacrificio.toISOString().slice(0, 10))}</span></span>} icono={CalendarDays} tono="blue"/>
    </div>
    <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2"><GraficaCrecimiento datos={graficaPeso}/><GraficaConsumo datos={graficaConsumo}/></div>
    <section><h2 className="mb-3 text-sm font-semibold text-slate-700">Accesos rápidos</h2><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[{ texto:"Control", href:`${base}/control/pesos`, Icon:Scale }, { texto:"Ventas", href:`${base}/ventas`, Icon:ShoppingCart }, { texto:"Bodega", href:`${base}/alimento`, Icon:Warehouse }, { texto:"Registros del lote", href:`/registros?lote=${encodeURIComponent(id)}`, Icon:Package }].map(({ texto, href, Icon }) => <Link key={texto} href={href} className="tarjeta flex min-h-14 items-center gap-3 p-3 text-sm font-semibold text-slate-800 transition hover:-translate-y-0.5 hover:bg-white"><Icon size={19} className="shrink-0 text-teal-700"/>{texto}</Link>)}</div></section>
  </main>;
}

function hoyISOdesdeSieteDias(hoy: string) {
  const [anio, mes, dia] = hoy.split("-").map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia - 6)).toISOString().slice(0, 10);
}
