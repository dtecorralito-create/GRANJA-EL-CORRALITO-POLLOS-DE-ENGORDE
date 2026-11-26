import { exigirUsuario } from "@/lib/auth";
import { hoyGranja, PARAMETROS_ETAPA } from "@/lib/lotes";
import { crearLote } from "./actions";
import Link from "next/link";
import { Aviso, Boton, CabeceraFormulario, Campo, CampoNumero, Chips, Navegacion } from "@/components/ui";

const GENETICAS = ["Cobb 500", "Ross 308", "Hubbard", "Arbor Acres"] as const;
export default async function NuevoLote({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { perfil } = await exigirUsuario();
  const error = (await searchParams).error;
  return <><main className="panel panel-formulario"><CabeceraFormulario titulo="Comienza un nuevo lote" detalle="Completa los datos iniciales de las aves." /><form action={crearLote} className="tarjeta formulario-hoja rejilla-formulario">
    {error && <div className="campo-completo"><Aviso>{error === "colision" ? "Se creó otro lote con la misma fecha y genética. Inténtalo de nuevo." : "Revisa los datos e inténtalo de nuevo."}</Aviso></div>}
    <Campo etiqueta="Fecha de ingreso"><input name="fecha_ingreso" type="date" defaultValue={hoyGranja()} required /></Campo>
    <CampoNumero etiqueta="Aves iniciales" unidad="aves" name="aves_iniciales" type="number" min="1" max="1000000" required />
    <div className="campo-completo"><Chips etiqueta="Genética" opciones={GENETICAS} name="genetica" /></div>
    <CampoNumero etiqueta="Días objetivo" unidad="días" name="dias_objetivo" type="number" min="20" max="90" defaultValue={PARAMETROS_ETAPA.diasObjetivoDefault} required />
    <Campo etiqueta="Galpón"><input name="galpon" /></Campo>
    <CampoNumero etiqueta="Área" unidad="m²" name="area_m2" type="number" step="any" />
    {perfil.rol === "admin" && <CampoNumero etiqueta="Costo total de pollitos" unidad="USD" name="costo_pollito_total" type="number" min="0" step="0.01" defaultValue="0" />}
    <Campo etiqueta="Proveedor"><input name="proveedor" /></Campo>
    <CampoNumero etiqueta="Peso inicial" unidad="lb" name="peso_inicial" type="number" min="0" step="any" />
    <div className="campo-completo"><Chips etiqueta="Unidad del peso inicial" name="unidad_peso" opciones={["lb", "g"]} /></div>
    <div className="campo-completo"><Campo etiqueta="Observación"><textarea name="obs" /></Campo></div>
    <div className="campo-completo acciones"><Boton type="submit">Crear lote</Boton><Link className="boton boton-secundario" href="/">Cancelar</Link></div>
  </form></main><Navegacion actual="Lotes" /></>;
}


