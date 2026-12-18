import "server-only";
import { exigirUsuario } from "@/lib/auth";
import { curvaDeGenetica } from "@/lib/curva-referencia";
import { calcularDkpis } from "@/lib/dkpi-calculos";
import { alimentoFaltantePorAve, calcularCostoLibra, costoPromedioAlimento, librasVivasVendidas } from "@/lib/costo-libra";
import { costoPollitoPorAve, hoyGranja, PARAMETROS_ETAPA } from "@/lib/lotes";
import { datosEtapa, parametrosEtapaDesdeFilas, porcentaje } from "@/lib/ficha-lote";
import type { FilaReporte, Reporte } from "@/lib/db/tipos-reportes";

type Supabase = Awaited<ReturnType<typeof exigirUsuario>>["supabase"];

const n = (v: unknown) => Number(v ?? 0);
const dos = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "—" : v.toFixed(2));
const usd = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "—" : `$${v.toFixed(2)}`);
const fecha = (v: string | null | undefined) => (v ? new Date(`${v.slice(0, 10)}T00:00:00`).toLocaleDateString("es-SV") : "—");

// Arma el resumen completo del lote (mismos cálculos que la ficha y el Resumen). Sin dinero para el operario.
export async function seccionesResumenLote(supabase: Supabase, id: string, admin: boolean): Promise<Reporte[]> {
  const hoy = hoyGranja();
  const [{ data: lote }, { data: resumen }, { data: bajas }, { data: pesos }, { data: referencias }, { data: parametros }, { data: entregas }, { data: individuales }] = await Promise.all([
    admin
      ? supabase.from("v_lotes").select("id_lote,fecha_ingreso,fecha_cierre,estado,aves_iniciales,dias_objetivo,genetica,galpon,area_m2,peso_inicial_lb,costo_pollito_total").eq("id_lote", id).maybeSingle()
      : supabase.from("v_lotes").select("id_lote,fecha_ingreso,fecha_cierre,estado,aves_iniciales,dias_objetivo,genetica,galpon,area_m2,peso_inicial_lb").eq("id_lote", id).maybeSingle(),
    supabase.from("v_lotes_resumen").select("bajas,vendidas,aves_vivas").eq("id_lote", id).maybeSingle(),
    supabase.from("bajas").select("fecha,motivo,num_ave").eq("id_lote", id),
    supabase.from("control_peso").select("edad_dias,peso_prom_lb").eq("id_lote", id).order("edad_dias"),
    supabase.from("tabla_referencia").select("genetica,edad_dias,peso_lb,consumo_dia_lb").order("edad_dias"),
    supabase.from("parametros").select("nombre,valor"),
    supabase.from("v_entregas_alimento").select("tipo_alimento,cantidad_lb,costo_lb").eq("id_lote", id),
    supabase.from("pesaje_individual").select("peso_vivo_lb").eq("id_lote", id).eq("es_outlier", false),
  ]);
  if (!lote) return [];
  const [{ data: ventas }, { data: gastos }, { data: sanidad }] = await Promise.all([
    admin
      ? supabase.from("v_ventas_admin").select("fecha,tipo_producto,aves_vendidas,peso_pesado_lb,peso_vivo_ref_lb,peso_vivo_real,ingreso_usd,precio_usd_lb,saldo_usd,estado_venta").eq("id_lote", id).neq("estado_venta", "Anulada")
      : supabase.from("v_ventas_op").select("fecha,tipo_producto,aves_vendidas,estado_venta").eq("id_lote", id).neq("estado_venta", "Anulada"),
    admin ? supabase.from("gastos_lote").select("categoria,monto").eq("id_lote", id) : Promise.resolve({ data: [] }),
    admin ? supabase.from("v_sanidad_admin").select("monto_usd").eq("id_lote", id) : Promise.resolve({ data: [] }),
  ]);

  const L = lote as typeof lote & { costo_pollito_total?: number };
  const conteoBajas = n(resumen?.bajas ?? (bajas ?? []).reduce((s, b) => s + n(b.num_ave ?? 1), 0));
  const avesVivas = n(resumen?.aves_vivas);
  const inicial = n(L.aves_iniciales);
  const diasObjetivo = n(L.dias_objetivo ?? PARAMETROS_ETAPA.diasObjetivoDefault);
  const etapa = datosEtapa(L.fecha_ingreso, L.estado === "Cerrado" && L.fecha_cierre ? L.fecha_cierre : hoy, diasObjetivo, parametrosEtapaDesdeFilas(parametros ?? []));
  const sacrificio = new Date(`${L.fecha_ingreso}T12:00:00Z`);
  sacrificio.setUTCDate(sacrificio.getUTCDate() + diasObjetivo - 1);
  const curva = curvaDeGenetica(referencias ?? [], L.genetica);
  const p = Object.fromEntries((parametros ?? []).map((x) => [x.nombre, n(x.valor)]));
  const costoAlimento = admin ? (entregas ?? []).reduce((s, e) => s + n(e.costo_lb) * n(e.cantidad_lb), 0) : 0;
  const costoSanidad = admin ? (sanidad ?? []).reduce((s, x) => s + n((x as { monto_usd?: number }).monto_usd), 0) : 0;
  const gastosLista = admin ? (gastos ?? []).map((g) => ({ categoria: (g as { categoria?: string }).categoria ?? "Otros", monto: n((g as { monto?: number }).monto) })) : [];
  const ventasLista = (ventas ?? []) as { fecha?: string; tipo_producto?: string; aves_vendidas: number; peso_pesado_lb?: number | null; peso_vivo_ref_lb?: number | null; peso_vivo_real?: boolean; ingreso_usd?: number; precio_usd_lb?: number; saldo_usd?: number; estado_venta: string }[];
  const dk = calcularDkpis({
    avesIniciales: inicial, bajas: conteoBajas, cerrado: L.estado === "Cerrado", avesVivas,
    ventas: ventasLista.map((v) => ({ fecha: v.fecha ?? hoy, aves: n(v.aves_vendidas), pesoClienteLb: n(v.peso_pesado_lb), pesoVivoLb: v.peso_vivo_ref_lb == null ? null : n(v.peso_vivo_ref_lb), real: Boolean(v.peso_vivo_real), ingreso: n(v.ingreso_usd), precioLb: n(v.precio_usd_lb) })),
    pesoInicial: n(L.peso_inicial_lb),
    pesos: (pesos ?? []).map((x) => ({ fecha: "", edad: n(x.edad_dias), peso: n(x.peso_prom_lb), esperado: null })),
    alimentoLb: (entregas ?? []).reduce((s, e) => s + n(e.cantidad_lb), 0),
    costoPollitos: admin ? n(L.costo_pollito_total) : 0, costoAlimento, costoSanidad, gastos: gastosLista,
    avesPorPesajeLb: (individuales ?? []).map((x) => n(x.peso_vivo_lb)), dias: Math.max(1, etapa.dia), edad: etapa.dia,
    areaM2: n(L.area_m2), bajasSerie: (bajas ?? []).map((x) => ({ fecha: x.fecha, aves: n(x.num_ave ?? 1) })), parametros: p,
  });
  const ultimoPeso = (pesos ?? []).length ? n((pesos ?? [])[(pesos ?? []).length - 1].peso_prom_lb) : null;
  const pesoHoyRef = curva.find((f) => n(f.edad_dias) === etapa.dia)?.peso_lb ?? null;
  const pesoSacrificio = curva.find((f) => n(f.edad_dias) === diasObjetivo)?.peso_lb ?? curva.at(-1)?.peso_lb ?? null;

  const secciones: Reporte[] = [];
  const tabla = (titulo: string, descripcion: string, filas: FilaReporte[], dinero = false) =>
    secciones.push({ titulo, descripcion, columnas: filas[0] ? Object.keys(filas[0]) : ["Sin registros"], filas, dinero });
  const filasIV = (pares: [string, string | number][]) => pares.map(([Indicador, Valor]) => ({ Indicador, Valor }));

  tabla("Datos del lote", "Identificación y fechas", filasIV([
    ["Lote", L.id_lote], ["Estado", L.estado], ["Galpón", L.galpon ?? "—"], ["Genética", L.genetica],
    ["Fecha de ingreso", fecha(L.fecha_ingreso)], ["Día actual", `${etapa.dia} de ${diasObjetivo}`],
    ["Sacrificio estimado", sacrificio.toLocaleDateString("es-SV", { timeZone: "UTC" })],
    ["Aves iniciales", inicial], ["Área", L.area_m2 ? `${dos(n(L.area_m2))} m²` : "—"],
    ["Densidad", L.area_m2 ? `${dos(inicial / n(L.area_m2))} aves/m²` : "—"],
    ...(admin ? [["Costo por pollito", usd(costoPollitoPorAve(n(L.costo_pollito_total), inicial))] as [string, string]] : []),
  ]));

  const k = Object.fromEntries(dk.kpis.map((x) => [x.nombre, x]));
  tabla("Producción", "Indicadores productivos (mismos cálculos que el Resumen)", filasIV([
    ["Aves vivas", `${avesVivas} de ${inicial}`], ["Viabilidad", `${dos(k["Viabilidad"]?.valor)} %`], ["Mortalidad", `${dos(porcentaje(conteoBajas, inicial))} % (${conteoBajas} aves)`],
    ["Peso actual por ave", ultimoPeso ? `${dos(ultimoPeso)} lb (${Math.round(ultimoPeso * 453.59237)} g)` : "Sin pesajes"],
    ["Peso esperado hoy", pesoHoyRef ? `${dos(n(pesoHoyRef))} lb` : "—"],
    ["Peso esperado al sacrificio", pesoSacrificio ? `${dos(n(pesoSacrificio))} lb por ave` : "—"],
    ["Engorde por día", `${dos(k["Engorde por día"]?.valor)} lb (${Math.round(n((k["Engorde por día"] as { gramos?: number })?.gramos))} g)`],
    ["Libras de pollo en pie", `${dos(k["Libras de pollo en pie"]?.valor)} lb`],
    ["Alimento consumido", `${dos((entregas ?? []).reduce((s, e) => s + n(e.cantidad_lb), 0))} lb`],
    ["Alimento por ave", `${dos(avesVivas ? (entregas ?? []).reduce((s, e) => s + n(e.cantidad_lb), 0) / Math.max(1, avesVivas + n(resumen?.vendidas)) : 0)} lb`],
    ["Conversión (ICA)", dos(k["Conversión (ICA)"]?.valor)],
    ["Uniformidad", k["Uniformidad"]?.valor == null ? "Sin pesaje individual" : `${dos(n(k["Uniformidad"]?.valor))} %`],
    ["Merma de peso", k["Merma de peso"]?.valor == null ? "Sin ventas con preventa" : `${dos(n(k["Merma de peso"]?.valor))} %`],
  ]));

  const motivos = new Map<string, number>();
  for (const b of bajas ?? []) motivos.set(b.motivo || "Sin motivo", (motivos.get(b.motivo || "Sin motivo") ?? 0) + n(b.num_ave ?? 1));
  tabla("Mortalidad por motivo", "Bajas acumuladas", [...motivos].sort((a, b) => b[1] - a[1]).map(([Motivo, Aves]) => ({ Motivo, Aves, "% de las bajas": dos(conteoBajas ? (Aves / conteoBajas) * 100 : 0) })));

  const tipos = new Map<string, { lb: number; costo: number }>();
  for (const e of entregas ?? []) { const t = tipos.get(e.tipo_alimento) ?? { lb: 0, costo: 0 }; t.lb += n(e.cantidad_lb); t.costo += n(e.costo_lb) * n(e.cantidad_lb); tipos.set(e.tipo_alimento, t); }
  tabla("Alimento por tipo", "Alimento entregado al lote", [...tipos].map(([Tipo, t]) => admin ? { Tipo, Libras: dos(t.lb), "Costo USD": dos(t.costo), "Costo por lb": t.lb ? `$${(t.costo / t.lb).toFixed(4)}` : "—" } : { Tipo, Libras: dos(t.lb) }), admin);

  if (admin) {
    const f = dk.finanzas;
    tabla("Inversión por categoría", "Todo lo utilizado para criar el lote", f.categorias.map((c) => ({ Categoría: c.categoria, "Monto USD": dos(c.monto), "% del total": dos(c.pct) })).concat([{ Categoría: "TOTAL", "Monto USD": dos(f.costoTotal), "% del total": "100.00" }]), true);
    const cl = calcularCostoLibra({
      costoPollitos: n(L.costo_pollito_total), costoAlimento, costoGastos: gastosLista.reduce((s, g) => s + g.monto, 0), costoSanidad, avesVivas,
      pesoActualLb: ultimoPeso, pesoSacrificioLb: pesoSacrificio == null ? null : n(pesoSacrificio),
      alimentoFaltanteLbPorAve: alimentoFaltantePorAve(curva.map((x) => ({ edad_dias: n(x.edad_dias), consumo_dia_lb: n((x as { consumo_dia_lb?: number }).consumo_dia_lb) })), etapa.dia, diasObjetivo),
      costoAlimentoLb: costoPromedioAlimento((entregas ?? []).map((e) => ({ cantidad_lb: n(e.cantidad_lb), costo_lb: e.costo_lb == null ? null : n(e.costo_lb) }))),
      librasVendidasLb: librasVivasVendidas(ventasLista as { estado_venta?: string; peso_pesado_lb?: number | null; peso_vivo_ref_lb?: number | null }[]),
      avesVendidas: (ventasLista as { estado_venta?: string; aves_vendidas: number }[]).filter((v) => (v.estado_venta ?? "Autorizada") === "Autorizada").reduce((s, v) => s + n(v.aves_vendidas), 0),
    });
    tabla("Finanzas", "Costos, rentabilidad y precios de referencia", filasIV([
      ["Invertido hasta hoy", usd(cl.invertido)], ["Ingresos por ventas", usd(f.ingreso)], ["Utilidad", usd(f.ingreso - f.costoTotal)],
      ["Rentabilidad", f.sinVentas ? "Sin ventas aún" : `${dos(f.rentabilidad)} %`], ["Dólares recuperados por dólar invertido", f.sinVentas ? "Sin ventas aún" : dos(f.roi)],
      ["Costo por libra hasta hoy", usd(cl.costoLbHoy)], ["Costo por libra al cierre (proyección)", usd(cl.costoLbCierre)],
      ["Costo por libra producida", usd(f.costoLb)], ["Costo por ave", usd(f.costoAve)], ["Costo de alimento por ave", usd(f.costoAlimentoAve)],
      ["Costo de alimento (% del total)", `${dos(f.pctAlimento)} %`], ["Precio mínimo de venta", `${usd(f.precioMinObjetivo)} por lb`],
      ["Margen por libra", f.sinVentas ? "Sin ventas aún" : usd(f.margenLb)], ["Punto de equilibrio", `${Math.ceil(n(f.puntoEqAves))} aves a ${usd(f.puntoEqPrecio)} por lb`],
    ]), true);
  }

  // Ventas separadas por tipo de producto (pollo vivo / procesado) y su total.
  const filaTipo = (etiqueta: string, lista: typeof ventasLista) => ({
    Tipo: etiqueta, Ventas: lista.length, Aves: lista.reduce((s, v) => s + n(v.aves_vendidas), 0),
    ...(admin ? {
      Libras: `${dos(lista.reduce((s, v) => s + n(v.peso_pesado_lb), 0))} lb`,
      Total: usd(lista.reduce((s, v) => s + n(v.ingreso_usd), 0)),
      "Por cobrar": usd(lista.reduce((s, v) => s + n(v.saldo_usd), 0)),
    } : {}),
  });
  const filasVentas = [
    filaTipo("Pollo vivo", ventasLista.filter((v) => (v.tipo_producto ?? "Vivo") === "Vivo")),
    filaTipo("Procesado", ventasLista.filter((v) => v.tipo_producto === "Procesado")),
    filaTipo("TOTAL", ventasLista),
  ];
  tabla("Ventas", "Por tipo de producto (sin anuladas)", filasVentas, admin);

  const score = dk.score;
  tabla("Score del lote", `Calificación: ${dos(score.total)} de 100 · ${score.nivel}`, (admin ? score.detalle : score.detalle.filter((x) => !["RENT", "COSTO_LB", "MARGEN_LB", "PCT_ALI"].includes(x.clave)))
    .map((x) => ({ Componente: x.nombre, Puntos: x.puntos, "Peso %": x.peso, Aporte: dos(x.aporte), Mejora: x.mejora })));
  return secciones;
}
