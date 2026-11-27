import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { calcularResumenCierre } from "@/lib/cierre-calculos";
import { PanelCierre } from "@/components/cierre/panel-cierre";

type Props = { params: Promise<{ id: string }> };

export default async function CierrePage({ params }: Props) {
  const { id } = await params;
  const { supabase } = await exigirUsuario("admin");
  const { data: lote } = await supabase.from("v_lotes").select("id_lote,fecha_ingreso,fecha_cierre,estado,aves_iniciales,costo_pollito_total").eq("id_lote", id).maybeSingle();
  if (!lote) notFound();
  const [{ data: conteo }, { data: ventas }, { data: pagos }, { data: controles }, { data: diarios }, { data: entregas }, { data: gastos }, { data: sanidad }, { data: foto }] = await Promise.all([
    supabase.from("v_lotes_resumen").select("aves_vivas,bajas,vendidas").eq("id_lote", id).maybeSingle(),
    supabase.from("v_ventas_admin").select("estado_venta,aves_vendidas,peso_pesado_lb,ingreso_usd").eq("id_lote", id),
    supabase.from("pagos_venta").select("id_venta,monto").in("id_venta", (await supabase.from("v_ventas_admin").select("id_venta").eq("id_lote", id)).data?.map((v) => v.id_venta) ?? []),
    supabase.from("control_peso").select("peso_prom_lb,fecha").eq("id_lote", id).order("fecha", { ascending: false }).limit(1),
    supabase.from("registro_diario").select("consumo_alimento_lb").eq("id_lote", id),
    supabase.from("v_entregas_alimento").select("cantidad_lb,costo_lb").eq("id_lote", id),
    supabase.from("gastos_lote").select("monto").eq("id_lote", id),
    supabase.from("v_sanidad_admin").select("monto_usd").eq("id_lote", id),
    supabase.from("cierres_lote").select("resumen,aves_ajustadas,fecha_cierre").eq("id_lote", id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const resueltas = (ventas ?? []).filter((v) => v.estado_venta === "Autorizada");
  const pendientes = (ventas ?? []).filter((v) => v.estado_venta === "Progreso").length;
  const cobrado = (pagos ?? []).reduce((s, p) => s + Number(p.monto), 0);
  const cobrosPendientes = Math.max(0, resueltas.reduce((s, v) => s + Number(v.ingreso_usd ?? 0), 0) - cobrado);
  const peso = Number(controles?.[0]?.peso_prom_lb ?? 0);
  const entradas = {
    avesIniciales: lote.aves_iniciales,
    mortalidad: conteo?.bajas ?? 0,
    avesVendidas: conteo?.vendidas ?? 0,
    avesVivas: conteo?.aves_vivas ?? 0,
    pesoPromedioLb: peso,
    alimentoLb: (diarios ?? []).reduce((s, x) => s + Number(x.consumo_alimento_lb ?? 0), 0),
    ingresosVentas: resueltas.reduce((s, x) => s + Number(x.ingreso_usd ?? 0), 0),
    ingresosExtra: 0,
    gastos: (gastos ?? []).reduce((s, x) => s + Number(x.monto), 0),
    costoAlimento: (entregas ?? []).reduce((s, x) => s + Number(x.cantidad_lb) * Number(x.costo_lb ?? 0), 0),
    costoSanidad: (sanidad ?? []).reduce((s, x) => s + Number(x.monto_usd ?? 0), 0),
    costoPollitos: Number(lote.costo_pollito_total ?? 0),
  };
  const datos = calcularResumenCierre(entradas);
  const fecha = lote.fecha_cierre ?? new Date().toISOString().slice(0, 10);
  return <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6"><header><p className="text-sm text-muted-foreground">{id} · Galpón</p><h1 className="text-2xl font-bold">Cierre del lote</h1><p className="text-muted-foreground">Resumen productivo y económico final</p></header><section className="tarjeta grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">{[["Aves iniciales", lote.aves_iniciales], ["Aves vivas", conteo?.aves_vivas ?? 0], ["Bajas", conteo?.bajas ?? 0], ["Vendidas", conteo?.vendidas ?? 0], ["Mortalidad", `${datos.mortalidadPct.toFixed(1)}%`], ["Peso promedio", `${peso.toFixed(2)} lb`], ["ICA", datos.ica.toFixed(2)], ["Ingresos", datos.ingresos]].map(([label, value]) => <div key={String(label)}><p className="text-xs text-muted-foreground">{label}</p><p className="tabular-nums text-lg font-semibold">{typeof value === "number" && label === "Ingresos" ? `$${value.toFixed(2)}` : value}</p></div>)}</section><section className="tarjeta grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">{[["Ingresos", datos.ingresos], ["Costo alimento", entradas.costoAlimento], ["Sanidad", entradas.costoSanidad], ["Gastos", entradas.gastos], ["Costo pollitos", entradas.costoPollitos], ["Utilidad", datos.utilidad], ["Costo por lb", datos.costoPorLb]].map(([label, value]) => <div key={String(label)}><p className="text-xs text-muted-foreground">{label}</p><p className="tabular-nums text-lg font-semibold">${Number(value).toFixed(2)}</p></div>)}</section><PanelCierre idLote={id} cerrado={lote.estado === "Cerrado"} foto={(foto?.resumen as Record<string, unknown>) ?? null} vivas={conteo?.aves_vivas ?? 0} ventasPendientes={pendientes} cobrosPendientes={cobrosPendientes} fecha={fecha}/></main>;
}
