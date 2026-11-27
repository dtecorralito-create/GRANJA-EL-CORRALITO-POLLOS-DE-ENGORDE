import { TarjetaLote } from "@/components/TarjetaLote";
import { curvaDeGenetica } from "@/lib/curva-referencia";
import { exigirUsuario } from "@/lib/auth";
import { acumularConsumoReferencia, interpolarReferencia, type FilaCurvaDalim } from "@/lib/dalim-calculos";
import type { Lote, ParametrosEtapa } from "@/lib/lotes";

export async function TarjetaLoteConDatos(props: { lote: Lote; hoy: string; grande?: boolean; ocultarCodigo?: boolean; conteos?: { bajas: number; vendidas: number }; parametros?: ParametrosEtapa }) {
  const { supabase } = await exigirUsuario();
  const { data } = await supabase.from("tabla_referencia").select("genetica,edad_dias,peso_lb,consumo_dia_lb,consumo_acum_lb");
  const filas = acumularConsumoReferencia(curvaDeGenetica((data ?? []) as FilaCurvaDalim[], props.lote.genetica));
  const dia = Math.max(0, Math.round((Date.parse(`${props.hoy}T00:00:00Z`) - Date.parse(`${props.lote.fecha_ingreso}T00:00:00Z`)) / 86400000) + 1);
  const objetivo = props.lote.dias_objetivo ?? props.parametros?.diasObjetivoDefault ?? 45;
  const refHoy = interpolarReferencia(filas, props.lote.genetica, dia);
  const refFin = interpolarReferencia(filas, props.lote.genetica, objetivo);
  return <TarjetaLote {...props} alimentacion={{ consumoHoyLbAve: refHoy?.consumo_dia_lb ?? null, pesoHoyLb: refHoy?.peso_lb ?? null, pesoSacrificioLb: refFin?.peso_lb ?? null }} />;
}
