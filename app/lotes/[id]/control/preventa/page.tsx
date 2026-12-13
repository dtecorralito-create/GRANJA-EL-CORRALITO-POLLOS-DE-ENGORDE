import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { resumenPreventa } from "@/lib/preventa";
import { Aviso, Boton, EstadoVacio, Tarjeta } from "@/components/ui";
import { CapturaPreventa } from "@/components/preventa/CapturaPreventa";
import { borrarPesaje } from "./actions";
import { Acordeon } from "@/components/ui/Acordeon";
import { PegarListaPesos } from "@/components/peso/PegarListaPesos";
import { PanelAnalisisPesos } from "@/components/peso/PanelAnalisisPesos";
import { analizarPesos } from "@/lib/analisis-pesos";
import { edadOperacion, referencia } from "@/lib/operacion-diaria";
import { hoyGranja } from "@/lib/lotes";

const formato = (valor: number) => new Intl.NumberFormat("es-SV", { maximumFractionDigits: 2 }).format(valor);

export default async function Preventa({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; mensaje?: string }> }) {
  const { id: segmento } = await params;
  const id = decodeURIComponent(segmento);
  const { supabase } = await exigirUsuario();
  const query = await searchParams;
  const [{ data: lote }, { data: pesajes }, { data: parametros }, { data: resumenLote }, { data: curva }, { data: edadIng }] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,estado,genetica,fecha_ingreso").eq("id_lote", id).maybeSingle(),
    supabase.from("pesaje_individual").select("id_registro,num_ave,fecha_pesaje,peso_vivo_lb,peso_vivo_g,es_outlier,created_by").eq("id_lote", id).is("lote_faena", null).order("num_ave", { ascending: false }),
    supabase.from("parametros").select("valor").eq("nombre", "OUTLIER_DESV_PCT").maybeSingle(),
    supabase.from("v_lotes_resumen").select("aves_vivas").eq("id_lote", id).maybeSingle(),
    supabase.from("tabla_referencia").select("genetica,edad_dias,peso_lb,consumo_dia_lb,consumo_acum_lb").order("edad_dias"),
    supabase.from("parametros").select("valor").eq("nombre", "EDAD_INGRESO_DIAS").maybeSingle(),
  ]);
  if (!lote) notFound();
  const registros = (pesajes ?? []).map((fila) => ({ peso_lb: Number(fila.peso_vivo_lb), es_outlier: fila.es_outlier }));
  const resumen = resumenPreventa(registros, Number(parametros?.valor ?? 30));
  const actualizados = resumen.clasificados;
  const avesVivas = Number(resumenLote?.aves_vivas ?? 0);
  const pesoRefHoy = lote ? referencia(curva ?? [], lote.genetica, edadOperacion(lote.fecha_ingreso, hoyGranja(), Number(edadIng?.valor ?? 1)), "peso_lb") || undefined : undefined;
  const analisisPendientes = analizarPesos(registros.map((r) => r.peso_lb), { avesVivas, pesoReferencia: pesoRefHoy });
  const siguiente = Math.max(0, ...(pesajes ?? []).map((fila) => Number(fila.num_ave))) + 1;

  return <main className="panel panel-formulario">
    <h1>Pesaje preventa</h1>
    <p>Registra el peso vivo de cada ave antes de la faena.</p>
    {query.error && <Aviso>{query.error}</Aviso>}{query.mensaje && <Aviso tipo="exito">{query.mensaje}</Aviso>}
    {lote.estado === "Activo" ? <Tarjeta><CapturaPreventa idLote={id} siguiente={siguiente} /></Tarjeta> : <Aviso>El lote está cerrado; no se pueden agregar pesajes.</Aviso>}
    {lote.estado === "Activo" && <Acordeon titulo="Pegar lista de pesos" detalle="Agrega muchas aves de una vez y mira la uniformidad">
      <PegarListaPesos modo="preventa" idLote={id} avesVivas={avesVivas} pesoReferencia={pesoRefHoy} activo />
    </Acordeon>}
    {analisisPendientes && <Tarjeta><h2>Uniformidad de las aves pesadas</h2><PanelAnalisisPesos a={analisisPendientes} /></Tarjeta>}
    <Tarjeta>
      <h2>Resumen del lote</h2>
      <p><strong>{resumen.n}</strong> aves pesadas · <strong>{resumen.nValidos}</strong> válidas · <strong>{resumen.outliers}</strong> atípicas</p>
      <p>Promedio válido: {resumen.nValidos ? `${formato(resumen.promedio)} lb · ${formato(resumen.promedio * 453.59237)} g` : "—"}</p>
      <p>Peso total: {formato(resumen.total)} lb · {formato(resumen.total * 453.59237)} g (incluye atípicas)</p>
      <p>Estas aves se usarán en la próxima venta para calcular la merma.</p>
      <Link className="boton boton-secundario" href={`/lotes/${encodeURIComponent(id)}/ventas`}>Ir a vender</Link>
    </Tarjeta>
    <Tarjeta>
      <h2>Aves pendientes</h2>
      {!pesajes?.length ? <EstadoVacio titulo="Sin aves pesadas" detalle="Al agregar una ave, aparecerá aquí." /> : <ul>{pesajes.map((fila, indice) => {
        const estado = actualizados[registros.length - 1 - indice]?.es_outlier;
        return <li key={fila.id_registro}>
          Ave #{fila.num_ave} · {formato(Number(fila.peso_vivo_lb))} lb ({formato(Number(fila.peso_vivo_g))} g) · {estado ? "Atípico · revisar" : "Válido"} · {fila.fecha_pesaje}
          <form action={borrarPesaje}><input type="hidden" name="id_lote" value={id} /><input type="hidden" name="id_registro" value={fila.id_registro} /><Boton variante="peligro" type="submit">Borrar</Boton></form>
        </li>;
      })}</ul>}
    </Tarjeta>
  </main>;
}
