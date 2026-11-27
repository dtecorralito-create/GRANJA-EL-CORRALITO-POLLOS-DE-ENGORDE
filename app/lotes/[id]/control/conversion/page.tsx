import { exigirUsuario } from "@/lib/auth";
import { notFound } from "next/navigation";
import { hoyGranja } from "@/lib/lotes";
import { calcularConversionSemanal } from "@/lib/conversion-calculos";
import { GraficaConversion } from "@/components/conversion/GraficaConversion";
import { EstadoVacio, Tarjeta } from "@/components/ui";
import type { ReferenciaConversion } from "@/lib/conversion-calculos";

export default async function PaginaConversion({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id); const { supabase } = await exigirUsuario();
  const [loteRes, diariosRes, entregasRes, controlesRes, bajasRes, resumenRes, curvaRes, parametrosRes] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,fecha_ingreso,fecha_cierre,estado,genetica,aves_iniciales,peso_inicial_lb").eq("id_lote", id).maybeSingle(),
    supabase.from("registro_diario").select("fecha,consumo_alimento_lb").eq("id_lote", id).order("fecha"),
    supabase.from("v_entregas_alimento").select("fecha,cantidad_lb").eq("id_lote", id).order("fecha"),
    supabase.from("control_peso").select("fecha,edad_dias,peso_prom_lb").eq("id_lote", id).order("fecha"),
    supabase.from("bajas").select("fecha").eq("id_lote", id).order("fecha"),
    supabase.from("v_lotes_resumen").select("aves_vivas").eq("id_lote", id).maybeSingle(),
    supabase.from("tabla_referencia").select("genetica,edad_dias,peso_lb,consumo_dia_lb").order("edad_dias"),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["EDAD_INGRESO_DIAS", "CONV_SEMANA_VERDE", "CONV_SEMANA_ROJO"]),
  ]);
  const lote = loteRes.data; if (!lote) notFound();
  const parametros = Object.fromEntries((parametrosRes.data ?? []).map((r) => [r.nombre, Number(r.valor)]));
  const referenciasRaw = curvaRes.data ?? [];
  const propias = referenciasRaw.filter((r) => r.genetica === lote.genetica);
  const referencias = (propias.length ? propias : referenciasRaw.filter((r) => r.genetica === "ESTANDAR")) as ReferenciaConversion[];
  const semanas = calcularConversionSemanal({ ingreso: lote.fecha_ingreso, fechaFin: lote.estado === "Cerrado" && lote.fecha_cierre ? lote.fecha_cierre : hoyGranja(), edadIngreso: parametros.EDAD_INGRESO_DIAS ?? 1, pesoInicial: Number(lote.peso_inicial_lb ?? 0), avesIniciales: Number(lote.aves_iniciales), bajasPorFecha: (bajasRes.data ?? []).map((b) => ({ fecha: b.fecha, cantidad: 1 })), registros: diariosRes.data ?? [], entregas: entregasRes.data ?? [], controles: (controlesRes.data ?? []).map((c) => ({ fecha: c.fecha, edad_dias: Number(c.edad_dias), peso_prom_lb: Number(c.peso_prom_lb) })), referencias, verde: parametros.CONV_SEMANA_VERDE ?? 10, rojo: parametros.CONV_SEMANA_ROJO ?? 20 });
  const ultima = [...semanas].reverse().find((s) => s.acumulada != null);
  const vivas = Number(resumenRes.data?.aves_vivas ?? 0);
  return <main className="panel mx-auto w-full max-w-6xl space-y-4 px-4 py-5">
    <header><h1 className="text-2xl font-semibold">Conversión del lote</h1><p className="mt-1 text-sm text-slate-600">{id} · {lote.genetica} · {vivas.toLocaleString("es-EC")} aves vivas</p></header>
    <Tarjeta><p className="text-sm text-slate-600">Conversión acumulada registrada</p><p className="mt-1 text-3xl font-semibold tabular-nums">{ultima?.acumulada == null ? "—" : `${ultima.acumulada.toFixed(2)} lb/lb`}</p><p className="mt-1 text-sm text-slate-600">Alimento registrado dividido entre la ganancia de biomasa disponible.</p></Tarjeta>
    {!semanas.length ? <EstadoVacio titulo="Aún no hay semanas" detalle="Registra alimento y controles de peso para ver la conversión." /> : <>
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white/80 lg:block"><table className="w-full min-w-[980px] text-left text-sm"><thead className="border-b bg-slate-50 text-slate-600"><tr>{["Semana", "Edad", "Fechas", "Alimento", "Alimento acum.", "Peso promedio", "Biomasa", "ICA semanal", "ICA acum.", "Referencia", "Estado"].map((h) => <th className="px-3 py-3" key={h}>{h}</th>)}</tr></thead><tbody>{semanas.map((s) => <tr key={s.semana} className="border-b last:border-0"><td className="px-3 py-3 font-medium">Semana {s.semana}</td><td className="px-3 py-3 tabular-nums">Día {s.edad}</td><td className="px-3 py-3 tabular-nums">{s.desde.slice(5)}–{s.hasta.slice(5)}</td><td className="px-3 py-3 tabular-nums">{s.alimentoLb ? `${s.alimentoLb.toFixed(1)} lb` : "—"}</td><td className="px-3 py-3 tabular-nums">{s.alimentoAcumuladoLb.toFixed(1)} lb</td><td className="px-3 py-3 tabular-nums">{s.pesoLb == null ? "—" : `${s.pesoLb.toFixed(2)} lb`}</td><td className="px-3 py-3 tabular-nums">{s.biomasaLb == null ? "—" : `${s.biomasaLb.toFixed(1)} lb`}</td><td className="px-3 py-3 tabular-nums">{s.real?.toFixed(2) ?? "—"}</td><td className="px-3 py-3 tabular-nums">{s.acumulada?.toFixed(2) ?? "—"}</td><td className="px-3 py-3 tabular-nums">{s.esperada?.toFixed(2) ?? "—"}</td><td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-xs ${s.estado === "verde" ? "bg-emerald-100 text-emerald-800" : s.estado === "amarillo" ? "bg-amber-100 text-amber-800" : s.estado === "rojo" ? "bg-rose-100 text-rose-800" : "bg-slate-100 text-slate-700"}`}>{s.estado === "info" ? "Sin datos" : s.estado}</span></td></tr>)}</tbody></table></div>      <div className="grid gap-3 lg:hidden">{semanas.map((s) => <article key={s.semana} className="tarjeta p-4"><div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold">Semana {s.semana} · día {s.edad}</h2><p className="mt-1 text-sm text-slate-600">{s.desde.slice(5)}–{s.hasta.slice(5)}</p></div><span className={`rounded-full px-2 py-1 text-xs ${s.estado === "verde" ? "bg-emerald-100 text-emerald-800" : s.estado === "amarillo" ? "bg-amber-100 text-amber-800" : s.estado === "rojo" ? "bg-rose-100 text-rose-800" : "bg-slate-100 text-slate-700"}`}>{s.estado === "info" ? "Sin datos" : s.estado}</span></div><dl className="mt-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-slate-500">Alimento</dt><dd className="tabular-nums">{s.alimentoLb.toFixed(1)} lb · acum. {s.alimentoAcumuladoLb.toFixed(1)} lb</dd></div><div><dt className="text-slate-500">Peso promedio</dt><dd className="tabular-nums">{s.pesoLb?.toFixed(2) ?? "—"} lb</dd></div><div><dt className="text-slate-500">Biomasa</dt><dd className="tabular-nums">{s.biomasaLb?.toFixed(1) ?? "—"} lb</dd></div><div><dt className="text-slate-500">ICA semanal / acumulado</dt><dd className="tabular-nums">{s.real?.toFixed(2) ?? "—"} / {s.acumulada?.toFixed(2) ?? "—"}</dd></div><div><dt className="text-slate-500">ICA de referencia</dt><dd className="tabular-nums">{s.esperada?.toFixed(2) ?? "—"}</dd></div></dl></article>)}</div>
      <GraficaConversion datos={semanas}/>
    </>}
  </main>;
}

