import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { curvaDeGenetica } from "@/lib/curva-referencia";
import { edadLote, hoyGranja } from "@/lib/lotes";
import { CalculadoraInversion, type LoteInversion } from "@/components/herramientas/CalculadoraInversion";

const n = (v: unknown) => Number(v ?? 0) || 0;

// Calculadora de inversión: solo el superadministrador.
export default async function PaginaCalculadoraInversion() {
  const { supabase, perfil } = await exigirUsuario("admin");
  if (!(perfil as { es_super?: boolean }).es_super) redirect("/?error=sin_permiso");
  const hoy = hoyGranja();
  const [{ data: lotes }, { data: resumenes }, { data: referencias }, { data: parametros }, { data: bodega }, { data: ultimos }] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,galpon,fecha_ingreso,genetica,costo_pollito_total,aves_iniciales,dias_objetivo").eq("estado", "Activo").order("fecha_ingreso", { ascending: false }),
    supabase.from("v_lotes_resumen").select("id_lote,aves_vivas"),
    supabase.from("tabla_referencia").select("genetica,edad_dias,consumo_dia_lb,peso_lb"),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["BULTO_LB", "EDAD_INGRESO_DIAS", "PRECIO_LB_DEFAULT"]),
    supabase.from("v_bodega_alimento").select("tipo_alimento,saldo_lb,costo_promedio_lb"),
    supabase.from("v_lotes").select("costo_pollito_total,aves_iniciales").order("fecha_ingreso", { ascending: false }).limit(1),
  ]);
  const p = Object.fromEntries((parametros ?? []).map((x) => [x.nombre, n(x.valor)]));
  const ids = (lotes ?? []).map((l) => l.id_lote);
  const vacio = { data: [] as Record<string, unknown>[] };
  const [{ data: controles }, { data: entregas }, { data: gastos }, { data: sanidad }, { data: ventas }, { data: extras }, { data: mermas }] = await Promise.all([
    ids.length ? supabase.from("control_peso").select("id_lote,edad_dias,peso_prom_lb,fecha").in("id_lote", ids).order("fecha") : vacio,
    ids.length ? supabase.from("v_entregas_alimento").select("id_lote,cantidad_lb,costo_lb").in("id_lote", ids) : vacio,
    ids.length ? supabase.from("gastos_lote").select("id_lote,monto,categoria").in("id_lote", ids) : vacio,
    ids.length ? supabase.from("v_sanidad_admin").select("id_lote,monto_usd").in("id_lote", ids) : vacio,
    ids.length ? supabase.from("v_ventas_admin").select("id_lote,aves_vendidas,peso_pesado_lb,peso_vivo_ref_lb,ingreso_usd").in("id_lote", ids).eq("estado_venta", "Autorizada") : vacio,
    ids.length ? supabase.from("ingresos_lote").select("id_lote,total").in("id_lote", ids).eq("estado", "Autorizado") : vacio,
    supabase.from("v_ventas_admin").select("merma_pct").eq("estado_venta", "Autorizada").eq("peso_vivo_real", true).not("merma_pct", "is", null),
  ]);
  const de = <T extends Record<string, unknown>>(lista: T[] | null, id: string) => (lista ?? []).filter((x) => x.id_lote === id);

  const datos: LoteInversion[] = (lotes ?? []).map((l) => {
    const gastosLote = de(gastos as Record<string, unknown>[], l.id_lote);
    const cat = new Map<string, number>([
      ["Pollitos", n(l.costo_pollito_total)],
      ["Alimento", de(entregas as Record<string, unknown>[], l.id_lote).reduce((s, x) => s + n(x.cantidad_lb) * n(x.costo_lb), 0)],
      ["Sanidad", de(sanidad as Record<string, unknown>[], l.id_lote).reduce((s, x) => s + n(x.monto_usd), 0)],
    ]);
    for (const g of gastosLote) cat.set(String(g.categoria || "Otros"), (cat.get(String(g.categoria || "Otros")) ?? 0) + n(g.monto));
    const ventasLote = de(ventas as Record<string, unknown>[], l.id_lote);
    const ctrl = de(controles as Record<string, unknown>[], l.id_lote).at(-1);
    return {
      id: l.id_lote, galpon: String(l.galpon ?? ""), genetica: String(l.genetica ?? ""),
      dia: edadLote(l.fecha_ingreso, hoy, p.EDAD_INGRESO_DIAS || 1), diaObjetivo: n(l.dias_objetivo) || 45,
      vivas: n(resumenes?.find((r) => r.id_lote === l.id_lote)?.aves_vivas),
      invertido: [...cat.values()].reduce((s, v) => s + v, 0),
      desglose: [...cat].map(([categoria, monto]) => ({ categoria, monto: Math.round(monto * 100) / 100 })).filter((x) => x.monto !== 0).sort((a, b) => b.monto - a.monto),
      ultimoPeso: ctrl ? { edad: n(ctrl.edad_dias), pesoLb: n(ctrl.peso_prom_lb) } : null,
      avesVendidas: ventasLote.reduce((s, v) => s + n(v.aves_vendidas), 0),
      lbVendidas: ventasLote.reduce((s, v) => s + (n(v.peso_vivo_ref_lb) > 0 ? n(v.peso_vivo_ref_lb) : n(v.peso_pesado_lb)), 0),
      ingresos: ventasLote.reduce((s, v) => s + n(v.ingreso_usd), 0) + de(extras as Record<string, unknown>[], l.id_lote).reduce((s, x) => s + n(x.total), 0),
    };
  });
  const listaMermas = (mermas ?? []).map((m) => n(m.merma_pct)).filter((x) => x > 0 && x < 60);
  const ultimo = ultimos?.[0];
  const curvas = Object.fromEntries([...new Set([...(lotes ?? []).map((l) => String(l.genetica ?? "")), "Cobb 500"])].map((g) => [g, curvaDeGenetica(referencias ?? [], g).map((f) => ({ edad_dias: n(f.edad_dias), consumo_dia_lb: n(f.consumo_dia_lb), peso_lb: n(f.peso_lb) }))]));

  return (
    <main className="mx-auto max-w-5xl space-y-5 p-4 pb-24 sm:p-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Calculadora de inversión</h1>
        <p className="mt-1 text-gray-700">Cuánto invertir, qué alimento comprar por etapa, el peso real después de la merma y cuánto ganas según cómo vendas.</p>
      </header>
      <CalculadoraInversion
        lotes={datos} curvas={curvas} bultoLb={p.BULTO_LB || 100} precioLbVenta={p.PRECIO_LB_DEFAULT || 1.25}
        bodega={(bodega ?? []).map((b) => ({ tipo: String(b.tipo_alimento), saldoLb: n(b.saldo_lb), costoLb: n(b.costo_promedio_lb) }))}
        mermaReal={listaMermas.length ? listaMermas.reduce((s, x) => s + x, 0) / listaMermas.length : null}
        precioPollito={ultimo && n(ultimo.aves_iniciales) > 0 ? n(ultimo.costo_pollito_total) / n(ultimo.aves_iniciales) : 0.85}
      />
    </main>
  );
}
