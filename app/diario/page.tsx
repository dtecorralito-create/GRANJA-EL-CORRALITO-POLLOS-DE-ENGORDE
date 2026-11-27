import Link from "next/link";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { CabeceraFormulario, EstadoVacio, Navegacion, Tarjeta } from "@/components/ui";

export default async function Diario() {
  const { supabase } = await exigirUsuario();
  const { data: lotes } = await supabase.from("v_lotes").select("id_lote,galpon,genetica,fecha_ingreso").eq("estado", "Activo").order("fecha_ingreso", { ascending: false });
  if (lotes?.length === 1) redirect(`/lotes/${encodeURIComponent(lotes[0].id_lote)}/control/diario`);
  return <><main className="panel">
    <CabeceraFormulario titulo="Registro diario" detalle="Elige el lote para anotar el consumo de hoy." tema="alimento" />
    {!lotes?.length ? <Tarjeta><EstadoVacio titulo="No hay lotes activos" detalle="Cuando inicies un lote podrás registrar su consumo diario." /></Tarjeta> : <div className="rejilla-tarjetas">{lotes.map((lote) => <Tarjeta key={lote.id_lote}><h2>{lote.id_lote}</h2><p>{lote.genetica}{lote.galpon ? ` · Galpón ${lote.galpon}` : ""}</p><Link className="boton boton-primario" href={`/lotes/${encodeURIComponent(lote.id_lote)}/control/diario`}>Registrar en este lote</Link></Tarjeta>)}</div>}
  </main><Navegacion actual="Diario" /></>;
}
