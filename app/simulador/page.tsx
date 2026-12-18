import { exigirUsuario } from "@/lib/auth";
import { curvaDeGenetica } from "@/lib/curva-referencia";
import { edadLote, hoyGranja } from "@/lib/lotes";
import { SimuladorPrecio, type LoteSimulador } from "@/components/simulador/SimuladorPrecio";

const n = (v: unknown) => Number(v ?? 0);

export default async function PaginaSimulador({ searchParams }: { searchParams: Promise<{ lote?: string }> }) {
  const { supabase } = await exigirUsuario("admin");
  const q = await searchParams;
  const hoy = hoyGranja();
  const [{ data: lotes }, { data: resumenes }, { data: referencias }, { data: parametros }] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,galpon,fecha_ingreso,genetica,costo_pollito_total").eq("estado", "Activo").order("fecha_ingreso", { ascending: false }),
    supabase.from("v_lotes_resumen").select("id_lote,aves_vivas"),
    supabase.from("tabla_referencia").select("genetica,edad_dias,peso_lb"),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["RENDIMIENTO_PCT", "MARGEN_OBJETIVO_PCT", "PRECIO_LB_DEFAULT"]),
  ]);
  const p = Object.fromEntries((parametros ?? []).map((x) => [x.nombre, n(x.valor)]));
  const ids = (lotes ?? []).map((l) => l.id_lote);
  const [{ data: preventa }, { data: controles }, { data: entregas }, { data: gastos }, { data: sanidad }, { data: ventas }] = ids.length
    ? await Promise.all([
        supabase.from("pesaje_individual").select("id_lote,peso_vivo_lb,fecha_pesaje").in("id_lote", ids).eq("es_outlier", false).is("lote_faena", null),
        supabase.from("control_peso").select("id_lote,fecha,edad_dias,peso_prom_lb").in("id_lote", ids).order("fecha"),
        supabase.from("v_entregas_alimento").select("id_lote,cantidad_lb,costo_lb").in("id_lote", ids),
        supabase.from("gastos_lote").select("id_lote,monto,categoria").in("id_lote", ids),
        supabase.from("v_sanidad_admin").select("id_lote,monto_usd").in("id_lote", ids),
        supabase.from("v_ventas_admin").select("id_lote,peso_pesado_lb,peso_vivo_ref_lb").in("id_lote", ids).eq("estado_venta", "Autorizada"),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }, { data: [] }, { data: [] }];

  const datos: LoteSimulador[] = (lotes ?? []).map((l) => {
    const vivas = n(resumenes?.find((r) => r.id_lote === l.id_lote)?.aves_vivas);
    const curva = curvaDeGenetica(referencias ?? [], l.genetica);
    const edadHoy = edadLote(l.fecha_ingreso, hoy);
    const refEn = (edad: number) => n(curva.find((f) => n(f.edad_dias) === edad)?.peso_lb);
    // Peso más reciente: preventa pendiente > último control proyectado a hoy con la curva > curva.
    const pv = (preventa ?? []).filter((x) => x.id_lote === l.id_lote);
    const ctrl = (controles ?? []).filter((x) => x.id_lote === l.id_lote).at(-1);
    let peso = 0;
    let fuente = "";
    if (pv.length) {
      peso = pv.reduce((s, x) => s + n(x.peso_vivo_lb), 0) / pv.length;
      fuente = `Pesaje preventa (${pv.length} aves)`;
    } else if (ctrl) {
      const refCtrl = refEn(n(ctrl.edad_dias));
      const refHoy = refEn(edadHoy);
      peso = refCtrl && refHoy ? n(ctrl.peso_prom_lb) * (refHoy / refCtrl) : n(ctrl.peso_prom_lb);
      fuente = refCtrl && refHoy && n(ctrl.edad_dias) !== edadHoy ? `Último control (día ${ctrl.edad_dias}: ${n(ctrl.peso_prom_lb).toFixed(2)} lb) proyectado a hoy con la curva` : `Control de peso del día ${ctrl.edad_dias}`;
    } else {
      peso = refEn(edadHoy);
      fuente = "Curva de referencia (sin pesajes)";
    }
    // Todos los costos del lote: pollitos, alimento, sanidad y CADA categoría de gastos (propios y compartidos).
    const cat = new Map<string, number>([
      ["Pollitos", n(l.costo_pollito_total)],
      ["Alimento", (entregas ?? []).filter((x) => x.id_lote === l.id_lote).reduce((s, x) => s + n(x.cantidad_lb) * n(x.costo_lb), 0)],
      ["Sanidad", (sanidad ?? []).filter((x) => x.id_lote === l.id_lote).reduce((s, x) => s + n(x.monto_usd), 0)],
    ]);
    for (const g of (gastos ?? []).filter((x) => x.id_lote === l.id_lote)) {
      const c = String(g.categoria || "Otros");
      cat.set(c, (cat.get(c) ?? 0) + n(g.monto));
    }
    const desglose = [...cat].map(([categoria, monto]) => ({ categoria, monto: Math.round(monto * 100) / 100 })).filter((d) => d.monto !== 0).sort((a, b) => b.monto - a.monto);
    const invertido = [...cat.values()].reduce((s, v) => s + v, 0);
    const lbVivas = vivas * peso;
    // Las aves ya vendidas también se produjeron con lo invertido: sus libras cuentan para el costo por libra.
    const lbVendidas = (ventas ?? []).filter((x) => x.id_lote === l.id_lote).reduce((s, x) => s + (n(x.peso_vivo_ref_lb) > 0 ? n(x.peso_vivo_ref_lb) : n(x.peso_pesado_lb)), 0);
    return { id: l.id_lote, galpon: l.galpon ?? "", dia: edadHoy, vivas, pesoLb: Math.round(peso * 100) / 100, fuentePeso: fuente, invertido: Math.round(invertido * 100) / 100, costoLbVivo: lbVivas + lbVendidas > 0 ? invertido / (lbVivas + lbVendidas) : 0, lbVendidas, desglose };
  });

  return (
    <main className="mx-auto max-w-4xl space-y-5 p-4 pb-24 sm:p-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Simulador de precio</h1>
        <p className="mt-1 text-gray-700">Escribe el precio por libra y cuántos pollos vas a vender: te digo cuánto pesan, cuánto ganas y qué precio te conviene, con los datos más recientes del lote.</p>
      </header>
      {datos.length
        ? <SimuladorPrecio lotes={datos} loteInicial={q.lote} precioInicial={p.PRECIO_LB_DEFAULT ?? 0} rendimientoPct={p.RENDIMIENTO_PCT ?? 90} />
        : <p className="tarjeta p-4 text-gray-700">No hay lotes activos para simular.</p>}
    </main>
  );
}
