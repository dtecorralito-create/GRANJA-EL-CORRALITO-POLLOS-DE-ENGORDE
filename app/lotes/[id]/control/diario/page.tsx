import { Acordeon } from "@/components/ui/Acordeon";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { edadOperacion, referencia, analisisDiario } from "@/lib/operacion-diaria";
import { hoyGranja } from "@/lib/lotes";
import { Aviso, CabeceraFormulario, EstadoVacio, Semaforo, Tarjeta } from "@/components/ui";
import { FormularioDiario } from "@/components/diario/FormularioDiario";
import { agruparPorDia, textoConsumo, type RegistroDiarioFila } from "@/lib/diario-dia";

export default async function DiarioLote({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const id = decodeURIComponent((await params).id);
  const [{ perfil, supabase }, query] = await Promise.all([exigirUsuario(), searchParams]);
  const [{ data: lote }, { data: resumen }, { data: registros }, { data: curva }, { data: parametros }, { data: bodega }] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,fecha_ingreso,genetica,estado").eq("id_lote", id).maybeSingle(),
    supabase.from("v_lotes_resumen").select("aves_vivas").eq("id_lote", id).maybeSingle(),
    supabase.from("registro_diario").select("*").eq("id_lote", id).order("fecha", { ascending: false }).order("created_at", { ascending: false }).limit(60),
    supabase.from("tabla_referencia").select("genetica,edad_dias,peso_lb,consumo_dia_lb,consumo_acum_lb").order("edad_dias"),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["EDAD_INGRESO_DIAS", "CONSUMO_DESV_VERDE", "CONSUMO_DESV_ROJO", "TEMP_AMPLITUD_VERDE", "TEMP_AMPLITUD_ROJO"]),
    supabase.from("v_bodega_alimento").select("tipo_alimento,saldo_lb"),
  ]);
  if (!lote) notFound();
  const p = Object.fromEntries((parametros ?? []).map((x) => [x.nombre, Number(x.valor)]));
  // Un día puede tener varios registros (mezcla de alimentos en el cambio de etapa): se suman.
  const ultimos = agruparPorDia((registros ?? []) as RegistroDiarioFila[]).slice(0, 7);
  const ultimo = ultimos[0];
  const vivas = Number(resumen?.aves_vivas ?? 0);
  const edadActual = edadOperacion(lote.fecha_ingreso, hoyGranja(), p.EDAD_INGRESO_DIAS ?? 1);
  const tipoActual = edadActual <= 7 ? "Preinicial" : edadActual <= 21 ? "Inicial" : "Engorde";
  const edad = ultimo ? edadOperacion(lote.fecha_ingreso, ultimo.fecha, p.EDAD_INGRESO_DIAS ?? 1) : 0;
  const ref = referencia(curva ?? [], lote.genetica, edad, "consumo_dia_lb");
  const analisis = ultimo ? analisisDiario(ultimo.consumoLb ?? 0, vivas, ref, ultimo.tempMin, ultimo.tempMax, p.CONSUMO_DESV_VERDE ?? 10, p.CONSUMO_DESV_ROJO ?? 20, p.TEMP_AMPLITUD_VERDE ?? 5, p.TEMP_AMPLITUD_ROJO ?? 7) : null;
  return <main className="panel panel-formulario">
    <CabeceraFormulario titulo="Registro diario" detalle={`${id} · ${lote.genetica} · ${vivas.toLocaleString("es-SV")} aves vivas`} tema="alimento" />
    {query.error && <Aviso>{query.error}</Aviso>}
    <Acordeon titulo="Registrar el día" detalle="Consumo, mezcla, agua y temperaturas" abierto>
    <FormularioDiario idLote={id} hoy={hoyGranja()} idRegistro={randomUUID()} activo={lote.estado === "Activo"} stock={Object.fromEntries((bodega ?? []).map((fila) => [fila.tipo_alimento, Number(fila.saldo_lb)]))} tipoInicial={tipoActual} />
    </Acordeon>
    {analisis && ultimo && <Tarjeta>
      <h2>Análisis del día {new Date(`${ultimo.fecha}T00:00:00`).toLocaleDateString("es-SV")} · {analisis.frase}</h2><Semaforo estado={analisis.estado === "Mal" ? "Mal" : analisis.estado === "Atención" ? "Atención" : "Bien"} />
      <p>{analisis.revisar}</p>
      {ultimo.tipos.length > 1 && <p>Mezcla del día: {ultimo.tipos.map((x) => `${x.tipo} ${x.lb.toFixed(2)} lb`).join(" + ")} = {(ultimo.consumoLb ?? 0).toFixed(2)} lb.</p>}
      <p>Consumo por ave: {analisis.porAve.toFixed(3)} lb ({Math.round(analisis.porAve * 453.59237).toLocaleString("es-SV")} g). Referencia: {ref.toFixed(3)} lb/ave. Desviación: {analisis.desviacion.toFixed(1)}% · {analisis.consumoEstado}.</p>
      <p>Amplitud térmica: {analisis.amplitud == null ? "Sin datos" : `${analisis.amplitud.toFixed(1)} °C`} · {analisis.tempEstado}.</p>
    </Tarjeta>}
    <Tarjeta><h2>Últimos 7 días</h2>
      {!ultimos.length ? <EstadoVacio titulo="Aún no hay registros" detalle="Guarda el consumo o una observación para iniciar el historial." /> : ultimos.map((d) => <article key={d.fecha} className="registro-diario-item">
        <h3>{new Date(`${d.fecha}T00:00:00`).toLocaleDateString("es-SV")}</h3>
        <p>Consumo: {textoConsumo(d)}</p>
        <p>Agua: {d.agua == null ? "—" : `${d.agua} L`} · Temperatura: {d.tempMin == null && d.tempMax == null ? "—" : `${d.tempMin ?? "—"} / ${d.tempMax ?? "—"} °C`}</p>
        {d.obs.length > 0 && <p>{d.obs.join(" · ")}</p>}
      </article>)}
    </Tarjeta>
    {perfil.rol === "admin" && <p><Link href={`/lotes/${encodeURIComponent(id)}`}>Volver al lote</Link></p>}
  </main>;
}
