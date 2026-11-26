import { randomUUID } from "node:crypto";
import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { analisisDiario, biomasa, diasProyectados, edadOperacion, estadoDesviacionPeso, estado, gdp, referencia, resumenMortalidad } from "@/lib/operacion-diaria";
import { Aviso, Boton, CabeceraFormulario, Campo, CampoNumero, Chips, Contador, Navegacion, Pestanas, Semaforo, Tarjeta, EstadoVacio } from "@/components/ui";
import { borrarBaja, guardarBajas, guardarDiario, guardarPeso } from "./actions";

const MOTIVOS = ["Problemas respiratorios", "Diarrea / digestivo", "Calor", "Frío", "Amontonamiento / asfixia", "Aplastamiento", "Deshidratación", "Desnutrición", "Problema de patas", "Infarto / ascitis", "Malformación", "Accidente", "Depredador", "Otra causa"] as const;
const TIPOS = ["Preiniciador", "Iniciador", "Crecimiento", "Engorde", "Finalizador"] as const;

export default async function ControlLote({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; guardado?: string; confirmar?: string; promedio?: string; id_operacion?: string }> }) {
  const { id: rutaId } = await params;
  const id = decodeURIComponent(rutaId);
  const { perfil, supabase } = await exigirUsuario();
  const query = await searchParams;
  const [{ data: lote }, { data: resumen }, { data: diarios }, { data: bajas }, { data: pesos }, { data: curva }, { data: parametros }] = await Promise.all([
    supabase.from("v_lotes").select("*").eq("id_lote", id).single(),
    supabase.from("v_lotes_resumen").select("*").eq("id_lote", id).maybeSingle(),
    supabase.from("registro_diario").select("*").eq("id_lote", id).order("fecha", { ascending: false }).limit(14),
    supabase.from("bajas").select("*").eq("id_lote", id).order("fecha", { ascending: false }).limit(1000),
    supabase.from("control_peso").select("*").eq("id_lote", id).order("fecha", { ascending: false }).limit(30),
    supabase.from("tabla_referencia").select("*").order("edad_dias"),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["EDAD_INGRESO_DIAS", "CONSUMO_DESV_VERDE", "CONSUMO_DESV_ROJO", "TEMP_AMPLITUD_VERDE", "TEMP_AMPLITUD_ROJO", "MORT_VERDE", "MORT_ROJO", "PESO_DESV_VERDE", "PESO_DESV_ROJO", "PESO_OBJETIVO_LB"]),
  ]);
  if (!lote) return <main className="panel"><EstadoVacio titulo="Lote no encontrado" detalle="Revisa el enlace e inténtalo de nuevo." /><Link href="/">Volver a lotes</Link></main>;
  const p = Object.fromEntries((parametros ?? []).map((x) => [x.nombre, Number(x.valor)]));
  const hoy = hoyGranja();
  const vivas = Number(resumen?.aves_vivas ?? lote.aves_iniciales);
  const edadHoy = edadOperacion(lote.fecha_ingreso, hoy, p.EDAD_INGRESO_DIAS ?? 1);
  const refConsumo = referencia(curva ?? [], lote.genetica, edadHoy, "consumo_dia_lb");
  const ultimo = diarios?.[0];
  const analisis = ultimo ? analisisDiario(Number(ultimo.consumo_alimento_lb ?? 0), vivas, refConsumo, ultimo.temp_min_c, ultimo.temp_max_c, p.CONSUMO_DESV_VERDE ?? 10, p.CONSUMO_DESV_ROJO ?? 20, p.TEMP_AMPLITUD_VERDE ?? 5, p.TEMP_AMPLITUD_ROJO ?? 7) : null;
  const mortalidad = resumenMortalidad(bajas ?? [], Number(lote.aves_iniciales));
  return <><main className="panel panel-formulario"><CabeceraFormulario titulo={`Control · ${id}`} detalle={`${lote.genetica} · día ${edadHoy} · ${vivas.toLocaleString("es-EC")} aves vivas`} tema="mortalidad" />
    <Pestanas activa="Control" enlaces={[{ nombre: "Ficha", href: `/lotes/${encodeURIComponent(id)}` }, { nombre: "Control", href: `/lotes/${encodeURIComponent(id)}/control` }, { nombre: "Alimento", href: `/lotes/${encodeURIComponent(id)}/alimento` }, { nombre: "Resumen", href: `/lotes/${encodeURIComponent(id)}/resumen` }, { nombre: "Ventas", href: `/lotes/${encodeURIComponent(id)}/ventas` }, { nombre: "Gastos", href: `/lotes/${encodeURIComponent(id)}/gastos` }]} />
    {query.error && <Aviso>{query.error}</Aviso>}{query.guardado && <Aviso tipo="exito">{query.guardado === "repetido" ? "Ya estaba registrado." : "Registro guardado correctamente."}</Aviso>}
    <div className="rejilla-tarjetas">
      <Tarjeta><h2>Registro diario</h2><form action={guardarDiario} className="rejilla-formulario"><input type="hidden" name="id_lote" value={id} />
        <Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={hoy} max={hoy} required /></Campo><CampoNumero etiqueta="Consumo total" unidad="lb o g" name="consumo" type="number" min="0" step="any" />
        <div className="campo-completo"><Chips etiqueta="Unidad de consumo" name="unidad" opciones={["lb", "g"]} /></div><div className="campo-completo"><Chips etiqueta="Tipo de alimento" name="tipo_alimento" opciones={TIPOS} /></div>
        <CampoNumero etiqueta="Agua" unidad="L" name="agua" type="number" min="0" step="any" /><CampoNumero etiqueta="Temperatura mínima" unidad="°C" name="temp_min" type="number" min="0" max="50" step="any" /><CampoNumero etiqueta="Temperatura máxima" unidad="°C" name="temp_max" type="number" min="0" max="50" step="any" />
        <div className="campo-completo"><Campo etiqueta="Observación"><textarea name="obs" /></Campo></div><div className="campo-completo"><Boton type="submit">Guardar día</Boton></div>
      </form></Tarjeta>
      <Tarjeta><h2>Registrar bajas</h2><form action={guardarBajas} className="rejilla-formulario"><input type="hidden" name="id_lote" value={id} /><input type="hidden" name="id_operacion" value={randomUUID()} />
        <input type="hidden" name="id_operacion" value={query.id_operacion ?? randomUUID()} /><Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={hoy} max={hoy} required /></Campo><Contador etiqueta="Cantidad de aves" name="cantidad" inicial={1} max={vivas} resultado={(cantidad) => `Quedarán ${Math.max(0, vivas - cantidad)} vivas`} />
        <div className="campo-completo"><Chips etiqueta="Motivo" name="motivo" opciones={MOTIVOS} /></div><div className="campo-completo"><Campo etiqueta="Peso por ave (opcional, lb o g; separados por comas)"><input name="pesos" inputMode="decimal" placeholder="Ej.: 1.2, 1.1" /></Campo></div><div className="campo-completo"><Chips etiqueta="Unidad de los pesos" name="unidad" opciones={["lb", "g"]} /></div>
        <div className="campo-completo"><Campo etiqueta="Observación"><textarea name="obs" /></Campo></div><div className="campo-completo"><Boton type="submit">Registrar bajas</Boton></div>
      </form></Tarjeta>
      <Tarjeta><h2>Control de peso</h2><form action={guardarPeso} className="rejilla-formulario"><input type="hidden" name="id_lote" value={id} />
        <Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={hoy} max={hoy} required /></Campo><CampoNumero etiqueta="Aves de muestra" unidad="aves" name="aves_muestra" type="number" min="1" required /><CampoNumero etiqueta="Peso total de la muestra" unidad="lb o g" name="peso_total" type="number" min="0" step="any" required />
        <div className="campo-completo"><Chips etiqueta="Unidad del peso total" name="unidad" opciones={["lb", "g"]} /></div><div className="campo-completo"><Campo etiqueta="Observación"><textarea name="obs" /></Campo></div>
        {query.confirmar && <><Aviso>El promedio de {query.promedio} lb se desvía más de 50% de la curva. Confirma que la unidad y la muestra son correctas.</Aviso><input type="hidden" name="confirmado" value="1" /></>}
        <div className="campo-completo"><Boton type="submit">{query.confirmar ? "Confirmar y guardar" : "Guardar peso"}</Boton></div>
      </form></Tarjeta>
    </div>
    {analisis && <Tarjeta><h2>Análisis del día · {analisis.frase}</h2><Semaforo estado={analisis.estado as "Bien" | "Atención" | "Mal"} /><p>{analisis.revisar}</p><p>Consumo: {analisis.porAve.toFixed(3)} lb/ave ({Math.round(analisis.porAve * 453.59237).toLocaleString("es-EC")} g) · desvío {analisis.desviacion.toFixed(1)}% · {analisis.consumoEstado}</p><p>Amplitud térmica: {analisis.amplitud == null ? "Sin datos" : `${analisis.amplitud.toFixed(1)} °C`} · {analisis.tempEstado}</p></Tarjeta>}
    <div className="rejilla-tarjetas"><Tarjeta><h2>Mortalidad acumulada</h2><p className="kpi-grande">{mortalidad.total} · {mortalidad.porcentaje.toFixed(2)}%</p><Semaforo estado={estado(mortalidad.porcentaje, p.MORT_VERDE ?? 4, p.MORT_ROJO ?? 6) as "Bien" | "Atención" | "Mal"} /><h3>Bajas por motivo</h3>{mortalidad.porMotivo.map((x) => <p key={x.motivo}>{x.motivo} · {x.cantidad} <span role="img" aria-label={`${x.cantidad} aves`} style={{ display: "inline-block", height: 8, width: `${Math.min(100, x.cantidad / Math.max(1, mortalidad.total) * 100)}%`, background: "#b75545" }} /></p>)}</Tarjeta>
      <Tarjeta><h2>Últimos registros diarios</h2>{(diarios ?? []).length ? diarios!.map((r) => <p key={r.id_registro}>{new Date(`${r.fecha}T00:00:00`).toLocaleDateString("es-EC")} · {r.consumo_alimento_lb == null ? "Sin consumo" : `${Number(r.consumo_alimento_lb).toFixed(2)} lb (${Math.round(Number(r.consumo_alimento_lb) * 453.59237)} g)`} · {r.tipo_alimento ?? "—"}</p>) : <EstadoVacio titulo="Sin registros" detalle="El registro diario aparecerá aquí." />}</Tarjeta>
      <Tarjeta><h2>Historial de bajas</h2>{(bajas ?? []).slice(0, 14).map((b) => <p key={b.id_baja}>{new Date(`${b.fecha}T00:00:00`).toLocaleDateString("es-EC")} · {b.motivo}{perfil.rol === "admin" && lote.estado === "Activo" ? <form action={borrarBaja} style={{ display: "inline" }}><input type="hidden" name="id_lote" value={id} /><input type="hidden" name="id_baja" value={b.id_baja} /><button className="boton boton-secundario" type="submit">Borrar</button></form> : null}</p>)}</Tarjeta>
      <Tarjeta><h2>Historial de peso</h2>{pesos?.[0] && (() => { const actual = Number(pesos[0].peso_prom_lb); const anterior = pesos[1]; const dias = anterior ? Math.max(0, Math.round((Date.parse(`${pesos[0].fecha}T00:00:00Z`) - Date.parse(`${anterior.fecha}T00:00:00Z`)) / 86400000)) : Math.max(0, Math.round((Date.parse(`${pesos[0].fecha}T00:00:00Z`) - Date.parse(`${lote.fecha_ingreso}T00:00:00Z`)) / 86400000)); const ganancia = gdp(actual, Number(anterior?.peso_prom_lb ?? lote.peso_inicial_lb ?? 0), dias); const bio = biomasa(vivas, actual); const proyeccion = diasProyectados(actual, p.PESO_OBJETIVO_LB ?? 6, ganancia); const ref = referencia(curva ?? [], lote.genetica, edadOperacion(lote.fecha_ingreso, pesos[0].fecha), "peso_lb"); const desv = ref ? (actual - ref) / ref * 100 : null; return <><p>Promedio: {actual.toFixed(2)} lb ({Math.round(actual * 453.59237)} g) · referencia {ref ? `${ref.toFixed(2)} lb` : "sin datos"}</p><p>Desvío de curva: {desv == null ? "—" : `${desv.toFixed(1)}%`} · <Semaforo estado={estadoDesviacionPeso(desv, p.PESO_DESV_VERDE ?? 5, p.PESO_DESV_ROJO ?? 10) as "Bien" | "Atención" | "Mal"} /></p><p>GDP: {ganancia.toFixed(3)} lb/día ({Math.round(ganancia * 453.59237)} g/día) · biomasa: {bio.toFixed(1)} lb</p><p>Proyección a {p.PESO_OBJETIVO_LB ?? 6} lb: {proyeccion == null ? "sin ganancia; no se puede proyectar" : proyeccion === 0 ? "objetivo alcanzado" : `~${proyeccion} días`}</p></>; })()}{(pesos ?? []).length ? pesos!.map((x) => <p key={x.id_control}>{new Date(`${x.fecha}T00:00:00`).toLocaleDateString("es-EC")} · {Number(x.peso_prom_lb).toFixed(2)} lb ({Math.round(Number(x.peso_prom_lb) * 453.59237)} g) · curva {x.peso_ref_lb == null ? "—" : `${Number(x.peso_ref_lb).toFixed(2)} lb`}</p>) : <EstadoVacio titulo="Sin pesajes" detalle="Registra una muestra para iniciar el historial." />}</Tarjeta></div>
  </main><Navegacion actual="Control" /></>;
}
