import { randomUUID } from "node:crypto";
import { Aviso } from "@/components/ui";
import ControlPesoForm from "@/components/peso/ControlPesoForm";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { edadOperacion, referencia } from "@/lib/operacion-diaria";
import { Acordeon } from "@/components/ui/Acordeon";
import { PegarListaPesos } from "@/components/peso/PegarListaPesos";

export default async function PaginaPesos({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; guardado?: string; id_control?: string }>;
}) {
  const [{ id: rutaId }, query] = await Promise.all([params, searchParams]);
  const id = decodeURIComponent(rutaId);
  const { supabase } = await exigirUsuario();
  const [loteRes, resumenRes, controlesRes, curvaRes, parametrosRes] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,fecha_ingreso,genetica,estado,peso_inicial_lb").eq("id_lote", id).maybeSingle(),
    supabase.from("v_lotes_resumen").select("aves_vivas").eq("id_lote", id).maybeSingle(),
    supabase.from("control_peso").select("id_control,fecha,edad_dias,aves_muestra,peso_prom_lb,peso_ref_lb,desviacion_pct,uniformidad_pct,cv_pct,obs").eq("id_lote", id).order("fecha", { ascending: true }).limit(500),
    supabase.from("tabla_referencia").select("genetica,edad_dias,peso_lb,consumo_dia_lb,consumo_acum_lb").order("edad_dias"),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["EDAD_INGRESO_DIAS", "PESO_DESV_VERDE", "PESO_DESV_ROJO", "PESO_OBJETIVO_LB"]),
  ]);
  if (!loteRes.data) return <main className="panel"><Aviso>No se encontró el lote o no tienes acceso.</Aviso></main>;
  const parametros = Object.fromEntries((parametrosRes.data ?? []).map((fila) => [fila.nombre, Number(fila.valor)]));
  const hoy = hoyGranja();
  const pesoRefHoy = referencia(curvaRes.data ?? [], loteRes.data.genetica, edadOperacion(loteRes.data.fecha_ingreso, hoy, parametros.EDAD_INGRESO_DIAS ?? 1), "peso_lb") || undefined;
  return <main className="panel mx-auto w-full max-w-3xl px-4 py-5">
    {query.guardado && <Aviso tipo="exito">{query.guardado === "repetido" ? "Ya estaba registrado." : "Control de peso guardado correctamente."}</Aviso>}
    {(loteRes.error || controlesRes.error || curvaRes.error || parametrosRes.error) && <Aviso>No se pudieron cargar todos los datos del control de peso.</Aviso>}
    <Acordeon titulo="Pegar lista de pesos" detalle="Uniformidad y si el promedio es real para la venta">
      <PegarListaPesos modo="semanal" idLote={id} avesVivas={Number(resumenRes.data?.aves_vivas ?? 0)} pesoReferencia={pesoRefHoy} fechaHoy={hoy} idControl={randomUUID()} activo={loteRes.data.estado === "Activo"} />
    </Acordeon>
    <ControlPesoForm
      idLote={id}
      fechaHoy={hoyGranja()}
      idControl={query.id_control || randomUUID()}
      error={query.error}
      curva={curvaRes.data ?? []}
      genetica={loteRes.data.genetica}
      ingreso={loteRes.data.fecha_ingreso}
      pesoInicial={Number(loteRes.data.peso_inicial_lb ?? 0)}
      edadIngreso={parametros.EDAD_INGRESO_DIAS ?? 1}
      verde={parametros.PESO_DESV_VERDE ?? 5}
      rojo={parametros.PESO_DESV_ROJO ?? 10}
      objetivo={parametros.PESO_OBJETIVO_LB ?? 6}
      controles={controlesRes.data ?? []}
      avesVivas={Number(resumenRes.data?.aves_vivas ?? 0)}
    />
  </main>;
}
