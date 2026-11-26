import { notFound } from "next/navigation";
import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { GENETICAS } from "@/lib/lotes";
import { actualizarLote } from "./actions";
import { Boton, Campo, CampoNumero, Chips, Navegacion } from "@/components/ui";
export default async function EditarLote({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { supabase } = await exigirUsuario("admin");
  const { id } = await params;
  const { data: lote } = await supabase.from("v_lotes").select("*").eq("id_lote", decodeURIComponent(id)).maybeSingle();
  if (!lote) notFound();
  const error = (await searchParams).error;
  const action = actualizarLote.bind(null, lote.id_lote);
  return <><main className="panel panel-formulario"><header className="encabezado-pagina"><div><span className="estado-etiqueta">{lote.id_lote}</span><h1>Editar lote</h1></div></header>{error && <p className="aviso aviso-error" role="alert">{error === "cerrado" ? "El lote está cerrado y no se puede editar." : "Revisa los datos e inténtalo de nuevo."}</p>}<form action={action} className="tarjeta rejilla-formulario">
    <Campo etiqueta="Fecha de ingreso"><input name="fecha_ingreso" type="date" defaultValue={lote.fecha_ingreso} required /></Campo>
    <CampoNumero etiqueta="Aves iniciales" unidad="aves" name="aves_iniciales" type="number" min="1" max="1000000" defaultValue={lote.aves_iniciales} required />
    <div className="campo-completo"><Chips etiqueta="Genética" opciones={GENETICAS} name="genetica" valor={lote.genetica} /></div>
    <CampoNumero etiqueta="Días objetivo" unidad="días" name="dias_objetivo" type="number" min="20" max="90" defaultValue={lote.dias_objetivo ?? 45} required />
    <Campo etiqueta="Galpón"><input name="galpon" defaultValue={lote.galpon ?? ""} /></Campo>
    <CampoNumero etiqueta="Área" unidad="m²" name="area_m2" type="number" step="any" defaultValue={lote.area_m2 ?? ""} />
    <CampoNumero etiqueta="Costo total de pollitos" unidad="USD" name="costo_pollito_total" type="number" min="0" step="0.01" defaultValue={lote.costo_pollito_total ?? 0} />
    <Campo etiqueta="Proveedor"><input name="proveedor" defaultValue={lote.proveedor ?? ""} /></Campo>
    <CampoNumero etiqueta="Peso inicial" unidad="lb" name="peso_inicial" type="number" min="0" step="any" defaultValue={lote.peso_inicial_lb ?? ""} />
    <div className="campo-completo"><Chips etiqueta="Unidad del peso inicial" name="unidad_peso" opciones={["lb", "g"]} /></div>
    <div className="campo-completo"><Campo etiqueta="Observación"><textarea name="obs" defaultValue={lote.obs ?? ""} /></Campo></div>
    <div className="campo-completo acciones"><Boton type="submit">Guardar cambios</Boton><Link className="boton boton-secundario" href={`/lotes/${encodeURIComponent(id)}`}>Cancelar</Link></div>
  </form></main><Navegacion actual="Lotes" /></>;
}
