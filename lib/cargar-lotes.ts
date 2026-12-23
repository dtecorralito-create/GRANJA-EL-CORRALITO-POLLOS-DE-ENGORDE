import type { crearClienteServidor } from "@/lib/supabase/server";
import type { FilaCurvaDalim } from "@/lib/dalim-calculos";
import type { ParametrosEtapa } from "@/lib/lotes";
import type { DatosLotes, ExtraResumen, VentaResumen } from "@/lib/resumen-lote";

type Cliente = Awaited<ReturnType<typeof crearClienteServidor>>;

// Trae en paralelo lo necesario para las tarjetas de lote. El operario no consulta nada de dinero.
export async function cargarDatosLotes(supabase: Cliente, ids: string[], admin: boolean): Promise<{ datos: DatosLotes; fallo: boolean }> {
  if (!ids.length) return { datos: { conteos: [], pesos: [], referencias: [], dinero: admin ? { ventas: [], extras: [], gastos: [], sanidad: [], entregas: [] } : null }, fallo: false };
  const [comunes, dinero] = await Promise.all([
    Promise.all([
      supabase.from("v_lotes_resumen").select("id_lote,bajas,vendidas").in("id_lote", ids),
      supabase.from("control_peso").select("id_lote,edad_dias,peso_prom_lb,fecha").in("id_lote", ids).order("fecha"),
      supabase.from("tabla_referencia").select("genetica,edad_dias,peso_lb,consumo_dia_lb,consumo_acum_lb"),
    ]),
    admin ? Promise.all([
      supabase.from("v_ventas_admin").select("id_lote,fecha,tipo_producto,ingreso_usd,saldo_usd,aves_vendidas,peso_pesado_lb,peso_vivo_ref_lb").in("id_lote", ids).eq("estado_venta", "Autorizada"),
      supabase.from("ingresos_lote").select("id_lote,fecha,total,pagado").in("id_lote", ids).eq("estado", "Autorizado"),
      supabase.from("gastos_lote").select("id_lote,monto").in("id_lote", ids),
      supabase.from("v_sanidad_admin").select("id_lote,monto_usd").in("id_lote", ids),
      supabase.from("v_entregas_alimento").select("id_lote,cantidad_lb,costo_lb").in("id_lote", ids),
    ]) : null,
  ]);
  const [conteos, pesos, referencias] = comunes;
  return {
    fallo: [...comunes, ...(dinero ?? [])].some((r) => r.error),
    datos: {
      conteos: conteos.data ?? [],
      pesos: pesos.data ?? [],
      referencias: (referencias.data ?? []) as FilaCurvaDalim[],
      dinero: dinero && {
        ventas: (dinero[0].data ?? []) as VentaResumen[],
        extras: (dinero[1].data ?? []) as ExtraResumen[],
        gastos: dinero[2].data ?? [],
        sanidad: dinero[3].data ?? [],
        entregas: dinero[4].data ?? [],
      },
    },
  };
}

export async function cargarParametrosLotes(supabase: Cliente) {
  const { data } = await supabase.from("parametros").select("nombre,valor").in("nombre", ["ETAPA_PREINICIAL_HASTA", "ETAPA_INICIAL_HASTA", "DIAS_FINALIZADOR", "DIAS_OBJETIVO_DEFAULT", "MORT_VERDE", "MORT_ROJO"]);
  const p = Object.fromEntries((data ?? []).map((f) => [f.nombre, Number(f.valor)]));
  const etapa: ParametrosEtapa = { preinicialHasta: p.ETAPA_PREINICIAL_HASTA, inicialHasta: p.ETAPA_INICIAL_HASTA, diasFinalizador: p.DIAS_FINALIZADOR, diasObjetivoDefault: p.DIAS_OBJETIVO_DEFAULT };
  return { etapa, mortalidad: { verde: p.MORT_VERDE ?? 4, rojo: p.MORT_ROJO ?? 6 } };
}
