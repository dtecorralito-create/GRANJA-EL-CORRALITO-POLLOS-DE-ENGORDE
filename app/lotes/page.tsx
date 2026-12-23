import Link from "next/link";
import { TarjetaLote } from "@/components/TarjetaLote";
import { EstadoVacio, Pestanas } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { cargarDatosLotes, cargarParametrosLotes } from "@/lib/cargar-lotes";
import { hoyGranja } from "@/lib/lotes";
import { resumirLote } from "@/lib/resumen-lote";

export const metadata = { title: "Lotes" };

export default async function PaginaLotes({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const { supabase, perfil } = await exigirUsuario();
  const cerrados = (await searchParams).ver === "cerrados";
  const [{ data: lotes, error }, parametros] = await Promise.all([
    supabase.from("v_lotes").select("*").eq("estado", cerrados ? "Cerrado" : "Activo").order("fecha_ingreso", { ascending: false }),
    cargarParametrosLotes(supabase),
  ]);
  const { datos, fallo } = await cargarDatosLotes(supabase, (lotes ?? []).map((l) => l.id_lote), perfil.rol === "admin");
  const hoy = hoyGranja();
  return <main className="panel">
    <header className="encabezado-pagina"><div><h1>Lotes</h1><p>Toca un lote para ver su ficha.</p></div>{perfil.rol === "admin" && <Link href="/lotes/nuevo" className="boton">Nuevo lote</Link>}</header>
    <div className="mb-4"><Pestanas activa={cerrados ? "Cerrados" : "Activos"} enlaces={[{ nombre: "Activos", href: "/lotes" }, { nombre: "Cerrados", href: "/lotes?ver=cerrados" }]} /></div>
    {error || fallo ? <p role="alert" className="aviso aviso-error">No se pudieron cargar los datos de los lotes. Revisa tu conexión y vuelve a intentar.</p>
      : lotes?.length ? <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">{lotes.map((lote) => <TarjetaLote key={lote.id_lote} lote={lote} resumen={resumirLote(lote, hoy, datos, parametros.etapa)} parametros={parametros.etapa} limites={parametros.mortalidad} />)}</div>
      : <div className="tarjeta"><EstadoVacio titulo={`Aún no hay lotes ${cerrados ? "cerrados" : "activos"}`} detalle={cerrados ? "Los lotes finalizados aparecerán aquí." : "Aquí aparecerán los lotes en marcha."} /></div>}
  </main>;
}
