import Link from "next/link";
import { TarjetaLoteConDatos } from "@/components/tarjeta-lote/TarjetaLoteConDatos";
import { EstadoVacio, Pestanas } from "@/components/ui";
import { EntradaTarjetas } from "@/components/ui/EntradaTarjetas";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";

export const metadata = { title: "Lotes" };

export default async function PaginaLotes({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const { supabase, perfil } = await exigirUsuario();
  const cerrados = (await searchParams).ver === "cerrados";
  const [{ data: lotes, error }, { data: filasParametros }, { data: resumenes }] = await Promise.all([
    supabase.from("v_lotes").select("*").eq("estado", cerrados ? "Cerrado" : "Activo").order("fecha_ingreso", { ascending: false }),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["ETAPA_PREINICIAL_HASTA", "ETAPA_INICIAL_HASTA", "DIAS_FINALIZADOR", "DIAS_OBJETIVO_DEFAULT"]),
    supabase.from("v_lotes_resumen").select("id_lote,bajas,vendidas"),
  ]);
  const p = Object.fromEntries((filasParametros ?? []).map((fila) => [fila.nombre, Number(fila.valor)]));
  const parametros = { preinicialHasta: p.ETAPA_PREINICIAL_HASTA, inicialHasta: p.ETAPA_INICIAL_HASTA, diasFinalizador: p.DIAS_FINALIZADOR, diasObjetivoDefault: p.DIAS_OBJETIVO_DEFAULT };
  const hoy = hoyGranja();
  return <main className="panel">
    <header className="encabezado-pagina"><div><h1>Lotes</h1><p>Toca un lote para ver su ficha.</p></div>{perfil.rol === "admin" && <Link href="/lotes/nuevo" className="boton">Nuevo lote</Link>}</header>
    <div className="mb-4"><Pestanas activa={cerrados ? "Cerrados" : "Activos"} enlaces={[{ nombre: "Activos", href: "/lotes" }, { nombre: "Cerrados", href: "/lotes?ver=cerrados" }]} /></div>
    {error ? <p role="alert" className="aviso aviso-error">No se pudieron cargar los lotes. Revisa tu conexión.</p>
      : lotes?.length ? <EntradaTarjetas><div className="rejilla-tarjetas">{lotes.map((lote) => {
        const conteo = resumenes?.find((fila) => fila.id_lote === lote.id_lote);
        return <TarjetaLoteConDatos key={lote.id_lote} lote={lote} hoy={hoy} parametros={parametros} conteos={{ bajas: Number(conteo?.bajas ?? 0), vendidas: Number(conteo?.vendidas ?? 0) }} />;
      })}</div></EntradaTarjetas>
      : <div className="tarjeta"><EstadoVacio titulo={`Aún no hay lotes ${cerrados ? "cerrados" : "activos"}`} detalle={cerrados ? "Los lotes finalizados aparecerán aquí." : "Aquí aparecerán los lotes en marcha."} /></div>}
  </main>;
}
