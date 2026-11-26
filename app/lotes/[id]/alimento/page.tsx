import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja, edadLote } from "@/lib/lotes";
import { planAlimento, TIPOS_ALIMENTO } from "@/lib/alimento";
import { registrarEntrega } from "./actions";
import { Boton, Campo, CampoNumero, Chips, Tarjeta, CabeceraFormulario, EstadoVacio } from "@/components/ui";
import { IdOperacion } from "@/components/ui/IdOperacion";
import { Aviso } from "@/components/ui";

const lbAG = (lb: number) => `${lb.toFixed(2)} lb (${(lb * 453.59237).toFixed(0)} g)`;
export default async function PaginaAlimento({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; mensaje?: string; id_operacion?: string }> }) {
  const { id } = await params;
  const query = await searchParams;
  const { perfil, supabase } = await exigirUsuario();
  const [{ data: lote }, { data: resumen }, { data: entregas }] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,fecha_ingreso,fecha_cierre,estado,aves_iniciales,genetica").eq("id_lote", id).maybeSingle(),
    supabase.from("v_lotes_resumen").select("aves_vivas").eq("id_lote", id).maybeSingle(),
    supabase.from("v_entregas_alimento").select("id_entrega,fecha,tipo_alimento,cantidad_lb,costo_lb,obs").eq("id_lote", id).order("fecha", { ascending: false }),
  ]);
  if (!lote) notFound();
  const edad = edadLote(lote.fecha_ingreso, lote.estado === "Cerrado" && lote.fecha_cierre ? lote.fecha_cierre : hoyGranja());
  const { data: consumoRef } = await supabase.from("tabla_referencia").select("consumo_dia_lb").eq("genetica", lote.genetica).eq("edad_dias", edad).maybeSingle();
  const aves = resumen?.aves_vivas ?? lote.aves_iniciales;
  const recomendacion = planAlimento(Number(consumoRef?.consumo_dia_lb ?? 0) * 453.59237, aves);
  const total = (entregas ?? []).reduce((s, e) => s + Number(e.cantidad_lb), 0);
  const costo = perfil.rol === "admin" ? (entregas ?? []).reduce((s, e) => s + Number(e.cantidad_lb) * Number(e.costo_lb ?? 0), 0) : null;
  return <main className="contenido">
    <CabeceraFormulario titulo="Alimento del lote" detalle={`${id} · día ${edad} · ${aves} aves vivas`} tema="alimento" />
    {query.error && <Aviso>{query.error}</Aviso>}
    {query.mensaje && <Aviso tipo="exito">{query.mensaje}</Aviso>}
    <Tarjeta><h2>¿Cuánto darles hoy?</h2><p>{recomendacion.gramosPorAve.toFixed(1)} g por pollo según la curva</p><p><strong>{lbAG(recomendacion.totalLb)}</strong> · {recomendacion.bultos.toFixed(2)} bultos de 100 lb</p></Tarjeta>
    {lote.estado === "Activo" && <Tarjeta><h2>Registrar entrega</h2><form action={registrarEntrega} className="rejilla-formulario">
      <input type="hidden" name="id_lote" value={id} /><IdOperacion valor={query.id_operacion ?? randomUUID()} />
      <Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={hoyGranja()} required /></Campo>
      <Chips etiqueta="Tipo de alimento" name="tipo_alimento" opciones={TIPOS_ALIMENTO} />
      <CampoNumero etiqueta="Cantidad" unidad="lb o bultos" name="cantidad" type="number" min="0.01" step="0.01" required />
      <Campo etiqueta="Unidad"><select name="unidad" defaultValue="lb"><option value="lb">Libras</option><option value="bulto">Bultos de 100 lb</option></select></Campo>
      {perfil.rol === "admin" && <CampoNumero etiqueta="Costo por libra" unidad="USD/lb" name="costo_lb" type="number" min="0" step="0.0001" defaultValue="0" />}
      <Campo etiqueta="Observación"><input name="obs" /></Campo><Boton type="submit">Guardar entrega</Boton>
    </form></Tarjeta>}
    <Tarjeta><h2>Entregas registradas</h2><p>Total: <strong>{lbAG(total)}</strong>{costo !== null && ` · Costo total: $${costo.toFixed(2)}`}</p>
      {!entregas?.length ? <EstadoVacio titulo="Sin entregas" detalle="Las entregas registradas aparecerán aquí." /> : <ul>{entregas.map(e => <li key={e.id_entrega}>{new Date(`${e.fecha}T12:00:00`).toLocaleDateString("es-EC")} · {e.tipo_alimento} · {lbAG(Number(e.cantidad_lb))}{costo !== null && ` · $${(Number(e.cantidad_lb) * Number(e.costo_lb ?? 0)).toFixed(2)}`}{e.obs ? ` · ${e.obs}` : ""}</li>)}</ul>}</Tarjeta>
  </main>;
}
