import { exigirUsuario } from "@/lib/auth";
import { hoyGranja, PARAMETROS_ETAPA } from "@/lib/lotes";
import { crearLote } from "./actions";
import Link from "next/link";
import { Aviso, Boton, CabeceraFormulario, Campo, CampoNumero, Chips } from "@/components/ui";
import PesoInicial from "@/components/peso/PesoInicial";
import { CostoPollito } from "@/components/lotes/CostoPollito";
import { randomUUID } from "node:crypto";

const GENETICAS = ["Cobb 500", "Ross 308", "Hubbard", "Arbor Acres"] as const;
export default async function NuevoLote({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { perfil } = await exigirUsuario();
  const error = (await searchParams).error;
  return <><main className="panel panel-formulario"><CabeceraFormulario titulo="Comienza un nuevo lote" detalle="Completa los datos iniciales de las aves." /><form action={crearLote} className="tarjeta formulario-hoja rejilla-formulario">
    {error && <div className="campo-completo"><Aviso>{error === "colision" ? "Se creó otro lote con la misma fecha y genética. Inténtalo de nuevo." : error === "repetido" ? "Ya estaba registrado." : "Revisa los datos e inténtalo de nuevo."}</Aviso></div>}
    <Campo etiqueta="Fecha de ingreso"><input name="fecha_ingreso" type="date" defaultValue={hoyGranja()} required /></Campo>
    <CampoNumero etiqueta="Aves iniciales" unidad="aves" name="aves_iniciales" type="number" min="1" max="1000000" required />
    <div className="campo-completo"><Chips etiqueta="Genética" opciones={GENETICAS} name="genetica" /></div>
    <CampoNumero etiqueta="Días objetivo" unidad="días" name="dias_objetivo" type="number" min="20" max="90" defaultValue={PARAMETROS_ETAPA.diasObjetivoDefault} required />
    <Campo etiqueta="Galpón"><input name="galpon" /></Campo>
    <CampoNumero etiqueta="Área" unidad="m²" name="area_m2" type="number" step="any" />
    {perfil.rol === "admin" && <CostoPollito avesIniciales={500} />}
    <Campo etiqueta="Proveedor"><input name="proveedor" /></Campo>
    <PesoInicial idOperacion={randomUUID()} />
    <div className="campo-completo"><Campo etiqueta="Observación"><textarea name="obs" /></Campo></div>
    <div className="campo-completo acciones"><Boton type="submit">Crear lote</Boton><Link className="boton boton-secundario" href="/">Cancelar</Link></div>
  </form></main></>;
}


