import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja, edadLote } from "@/lib/lotes";
import { calcularKpis } from "@/lib/kpis";
import GraficaPeso from "./GraficaPeso";
import { CabeceraFormulario, Tarjeta, Semaforo, EstadoVacio, Aviso } from "@/components/ui";

const formato = (n: number | null, unidad: string) => n === null ? "—" : `${n.toFixed(2)} ${unidad}`.trim();
export default async function PaginaResumen({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await exigirUsuario();
  const [{ data: lote }, { data: resumen }, { data: bajas }, { data: pesos }, { data: entregas }, { data: ventas }, { data: parametros }] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,fecha_ingreso,fecha_cierre,estado,aves_iniciales,genetica,peso_inicial_lb").eq("id_lote", id).maybeSingle(),
    supabase.from("v_lotes_resumen").select("bajas,vendidas,aves_vivas").eq("id_lote", id).maybeSingle(),
    supabase.from("bajas").select("id_baja").eq("id_lote", id),
    supabase.from("control_peso").select("fecha,edad_dias,peso_prom_lb,peso_ref_lb").eq("id_lote", id).order("fecha"),
    supabase.from("v_entregas_alimento").select("cantidad_lb").eq("id_lote", id),
    supabase.from("v_ventas_op").select("aves_vendidas,peso_pesado_lb").eq("id_lote", id).eq("estado_venta", "Autorizada"),
    supabase.from("parametros").select("nombre,valor"),
  ]);
  if (!lote) notFound();
  const { data: referencias } = await supabase.from("tabla_referencia").select("edad_dias,peso_lb").eq("genetica", lote.genetica);
  const fin = lote.estado === "Cerrado" && lote.fecha_cierre ? lote.fecha_cierre : hoyGranja();
  const dias = Math.max(0, edadLote(lote.fecha_ingreso, fin) - 1);
  const ventasOk = ventas ?? [];
  const avesVendidas = Number(resumen?.vendidas ?? 0);
  const lbVendidas = ventasOk.reduce((s, v) => s + Number(v.peso_pesado_lb ?? 0), 0);
  const vivos = Number(resumen?.aves_vivas ?? Math.max(0, lote.aves_iniciales - Number(resumen?.bajas ?? 0)));
  const pesoActual = pesos?.length ? Number(pesos[pesos.length - 1].peso_prom_lb) : Number(lote.peso_inicial_lb ?? 0);
  const mortalidad = bajas?.length ?? 0;
  const p = Object.fromEntries((parametros ?? []).map(x => [x.nombre, Number(x.valor)]));
  const edadActual = edadLote(lote.fecha_ingreso, fin);
  const esperado = Number((pesos?.length ? pesos[pesos.length - 1].peso_ref_lb : null) ?? referencias?.find(x => x.edad_dias === edadActual)?.peso_lb ?? 0);
  const k = calcularKpis({ avesIniciales: lote.aves_iniciales, mortalidad, avesVendidas, cerrado: lote.estado === "Cerrado", pesoInicial: Number(lote.peso_inicial_lb ?? 0), pesoActual, pesoEsperado: esperado, dias, alimentoLb: (entregas ?? []).reduce((s, e) => s + Number(e.cantidad_lb), 0), lbVendidas, avesVivas: vivos, pesos: (pesos ?? []).map(x => ({ fecha: x.fecha, peso: Number(x.peso_prom_lb) })), parametros: { VIAB_VERDE: p.VIAB_VERDE ?? 96, VIAB_ROJO: p.VIAB_ROJO ?? 94, MORT_VERDE: p.MORT_VERDE ?? 4, MORT_ROJO: p.MORT_ROJO ?? 6, ICA_VERDE: p.ICA_VERDE ?? 2.3, ICA_ROJO: p.ICA_ROJO ?? 2.5, GDP_VERDE: p.GDP_VERDE ?? 0.132, GDP_ROJO: p.GDP_ROJO ?? 0.121, PESO_DESV_VERDE: p.PESO_DESV_VERDE ?? 5, PESO_DESV_ROJO: p.PESO_DESV_ROJO ?? 10 } });
  const curvaMap = new Map((referencias ?? []).map(x => [x.edad_dias, Number(x.peso_lb)]));
  const chart = (pesos ?? []).map(x => ({ edad: x.edad_dias, real: Number(x.peso_prom_lb), curva: Number(x.peso_ref_lb ?? curvaMap.get(x.edad_dias) ?? 0) || null }));
  return <main className="contenido"><CabeceraFormulario titulo="Resumen productivo" detalle={`${id} · ${lote.estado}`} />
    {!ventas?.length && lote.estado === "Activo" && <Aviso tipo="exito">La viabilidad es provisional mientras el lote está activo y aún no tiene ventas autorizadas.</Aviso>}
    <div className="rejilla-tarjetas">{k.kpis.map(item => <Tarjeta key={item.numero}><h2>{item.nombre}</h2><p className="valor-kpi">{formato(item.valor, item.unidad)}</p><Semaforo estado={item.estado === "verde" ? "Bien" : item.estado === "amarillo" || item.estado === "info" ? "Atención" : "Mal"} /><p>{item.rango}</p><details><summary>¿Qué significa?</summary><p>{item.explica}</p>{item.extra && <p>{item.extra}</p>}</details></Tarjeta>)}</div>
    <Tarjeta><h2>Peso promedio frente a la curva</h2>{chart.length ? <GraficaPeso datos={chart} /> : <EstadoVacio titulo="Sin controles de peso" detalle="Registra controles para comparar el crecimiento con la curva." />}</Tarjeta>
  </main>;
}
