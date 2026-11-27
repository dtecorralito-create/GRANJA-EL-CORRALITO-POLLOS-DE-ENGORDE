import { notFound } from "next/navigation";
import { curvaDeGenetica } from "@/lib/curva-referencia";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja, edadLote } from "@/lib/lotes";
import { calcularDkpis } from "@/lib/dkpi-calculos";
import { PanelKpis } from "@/components/kpis/PanelKpis";
import { costoPollitoPorAve } from "@/lib/lotes";

export default async function PaginaResumen({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, perfil } = await exigirUsuario();
  const admin = perfil.rol === "admin";
  const [{ data: lote }, { data: resumen }, { data: bajas }, { data: pesos }, { data: entregas }, { data: ventas }, { data: parametros }, { data: individuales }] = await Promise.all([
    admin
      ? supabase.from("v_lotes").select("id_lote,fecha_ingreso,fecha_cierre,estado,aves_iniciales,genetica,peso_inicial_lb,costo_pollito_total").eq("id_lote", id).maybeSingle()
      : supabase.from("v_lotes").select("id_lote,fecha_ingreso,fecha_cierre,estado,aves_iniciales,genetica,peso_inicial_lb").eq("id_lote", id).maybeSingle(),
    supabase.from("v_lotes_resumen").select("bajas,vendidas,aves_vivas").eq("id_lote", id).maybeSingle(),
    supabase.from("bajas").select("fecha,num_ave").eq("id_lote", id).order("fecha"),
    supabase.from("control_peso").select("fecha,edad_dias,peso_prom_lb,peso_ref_lb").eq("id_lote", id).order("fecha"),
    supabase.from("v_entregas_alimento").select("cantidad_lb,costo_lb").eq("id_lote", id),
    admin ? supabase.from("v_ventas_admin").select("fecha,aves_vendidas,peso_pesado_lb,peso_vivo_ref_lb,peso_vivo_real,ingreso_usd,precio_usd_lb,merma_lb").eq("id_lote", id).eq("estado_venta", "Autorizada") : supabase.from("v_ventas_op").select("fecha,aves_vendidas").eq("id_lote", id).eq("estado_venta", "Autorizada"),
    supabase.from("parametros").select("nombre,valor"),
    supabase.from("pesaje_individual").select("peso_vivo_lb").eq("id_lote", id).eq("es_outlier", false),
  ]);
  if (!lote) notFound();
  const [{ data: referencias }, { data: gastos }, { data: sanidad }] = await Promise.all([
    supabase.from("tabla_referencia").select("genetica,edad_dias,peso_lb"),
    admin ? supabase.from("gastos_lote").select("categoria,monto").eq("id_lote", id) : Promise.resolve({ data: [] }),
    admin ? supabase.from("v_sanidad_admin").select("monto_usd").eq("id_lote", id) : Promise.resolve({ data: [] }),
  ]);
  const curvaLote = curvaDeGenetica(referencias ?? [], lote.genetica);
  const fin = lote.estado === "Cerrado" && lote.fecha_cierre ? lote.fecha_cierre : hoyGranja();
  const dias = Math.max(0, edadLote(lote.fecha_ingreso, fin) - 1);
  const edad = edadLote(lote.fecha_ingreso, fin);
  const ventasRows = ventas ?? [];
  const ventasK = ventasRows.map((v) => {
    const row = v as { aves_vendidas: number; peso_pesado_lb?: number | null; peso_vivo_ref_lb?: number | null; fecha?: string; peso_vivo_real?: boolean; ingreso_usd?: number; precio_usd_lb?: number };
    return { fecha: row.fecha ?? fin, aves: Number(row.aves_vendidas), pesoClienteLb: Number(row.peso_pesado_lb ?? 0), pesoVivoLb: row.peso_vivo_ref_lb == null ? null : Number(row.peso_vivo_ref_lb), real: Boolean(row.peso_vivo_real), ingreso: Number(row.ingreso_usd ?? 0), precioLb: Number(row.precio_usd_lb ?? 0) };
  });
  const p = Object.fromEntries((parametros ?? []).map((x) => [x.nombre, Number(x.valor)]));
  const costoAlimento = admin ? (entregas ?? []).reduce((s, e) => s + Number(e.costo_lb ?? 0) * Number(e.cantidad_lb), 0) : 0;
  const entregasLb = (entregas ?? []).reduce((s, e) => s + Number(e.cantidad_lb), 0);
  const avesVivas = Number(resumen?.aves_vivas ?? Math.max(0, lote.aves_iniciales - Number(resumen?.bajas ?? 0) - Number(resumen?.vendidas ?? 0)));
  const mortalidad = (bajas ?? []).reduce((s, r) => s + Number(r.num_ave ?? 1), 0);
  const pesoDatos = (pesos?.length ? pesos.map((x) => ({ fecha: x.fecha, edad: Number(x.edad_dias), peso: Number(x.peso_prom_lb), esperado: x.peso_ref_lb == null ? Number(curvaLote.find((r) => r.edad_dias === x.edad_dias)?.peso_lb ?? 0) || null : Number(x.peso_ref_lb) })) : [{ fecha: lote.fecha_ingreso, edad: 0, peso: Number(lote.peso_inicial_lb ?? 0), esperado: Number(curvaLote.find((r) => r.edad_dias === 0)?.peso_lb ?? 0) || null }]);
  const datos = calcularDkpis({
    avesIniciales: Number(lote.aves_iniciales), bajas: mortalidad, cerrado: lote.estado === "Cerrado", avesVivas,
    ventas: ventasK, pesoInicial: Number(lote.peso_inicial_lb ?? 0), pesos: pesoDatos,
    alimentoLb: entregasLb, costoPollitos: admin ? Number((lote as typeof lote & { costo_pollito_total?: number }).costo_pollito_total ?? 0) : 0, costoAlimento,
    costoSanidad: admin ? (sanidad ?? []).reduce((s, r) => s + Number(r.monto_usd ?? 0), 0) : 0,
    gastos: admin ? (gastos ?? []).map((r) => ({ categoria: r.categoria ?? "Otros", monto: Number(r.monto) })) : [],
    avesPorPesajeLb: (individuales ?? []).map((r) => Number(r.peso_vivo_lb)), dias, edad, areaM2: 0, parametros: p,
  });
  datos.graficas.mortalidad = (bajas ?? []).reduce<{ fecha: string; aves: number }[]>((acum, fila) => {
    const anterior = acum.at(-1)?.aves ?? 0;
    acum.push({ fecha: fila.fecha, aves: anterior + Number(fila.num_ave ?? 1) });
    return acum;
  }, []);
  if (!admin) {
    datos.score.detalle = datos.score.detalle.filter((fila) => !["RENT", "COSTO_LB", "MARGEN_LB", "PCT_ALI"].includes(fila.clave));
  }
  const datosPanel = {
    kpis: admin ? datos.kpis : datos.kpis.filter((item) => item.nombre !== "Alimento por libra producida"),
    score: datos.score,
    graficas: datos.graficas,
    resumen: { cv: datos.resumen.cv },
    ...(admin ? { finanzas: datos.finanzas } : {}),
  };
  return <main className="space-y-5 p-4 sm:p-6">{admin && <section className="tarjeta p-4"><p className="text-sm text-muted-foreground">Costo por pollito</p><p className="tabular-nums text-2xl font-semibold">${costoPollitoPorAve(Number((lote as typeof lote & { costo_pollito_total?: number }).costo_pollito_total ?? 0), Number(lote.aves_iniciales)).toFixed(2)}</p></section>}<PanelKpis datos={datosPanel} admin={admin}/></main>;
}
