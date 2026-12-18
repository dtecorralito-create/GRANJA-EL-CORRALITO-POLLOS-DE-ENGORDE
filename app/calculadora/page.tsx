import { exigirUsuario } from "@/lib/auth";
import { edadLote, hoyGranja } from "@/lib/lotes";
import { CalculadoraAlimento } from "@/components/herramientas/CalculadoraAlimento";
import type { FilaCurva } from "@/lib/herramientas-calculos";

export default async function PaginaCalculadora() {
  const { supabase } = await exigirUsuario();
  const [{ data: curvaRaw }, { data: lotesRaw }, { data: bajas }, { data: parametros }] = await Promise.all([
    supabase.from("tabla_referencia").select("genetica,edad_dias,consumo_dia_lb,peso_lb").order("edad_dias"),
    supabase.from("lotes").select("id_lote,fecha_ingreso,genetica,aves_iniciales,dias_objetivo,estado").eq("estado", "Activo"),
    supabase.from("bajas").select("id_lote,num_ave"),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["EDAD_INGRESO_DIAS", "BULTO_LB"]),
  ]);
  const valores = new Map((parametros ?? []).map((item) => [item.nombre, Number(item.valor)]));
  const hoy = hoyGranja();
  const lotes = await Promise.all((lotesRaw ?? []).map(async (lote) => {
    const bajasLote = (bajas ?? []).filter((fila) => fila.id_lote === lote.id_lote).length;
    const { data: vivas } = await supabase.rpc("aves_vivas", { p_id_lote: lote.id_lote });
    return { id: lote.id_lote, genetica: lote.genetica, aves: Number(vivas ?? Math.max(0, lote.aves_iniciales - bajasLote)), dia: Math.max(1, edadLote(lote.fecha_ingreso, hoy, valores.get("EDAD_INGRESO_DIAS") || 1)), diasObjetivo: lote.dias_objetivo ?? 45 };
  }));
  return <main className="mx-auto w-full max-w-5xl p-4 pb-24 sm:p-8"><CalculadoraAlimento curva={(curvaRaw ?? []) as FilaCurva[]} lotes={lotes} bultoLb={valores.get("BULTO_LB") || 100} /></main>;
}
