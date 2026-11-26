import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { TarjetaLote } from "@/components/TarjetaLote";
import Link from "next/link";

export default async function Lote({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { supabase, perfil } = await exigirUsuario();
  const { id } = await params;
  const { data: lote } = await supabase
    .from("v_lotes")
    .select("*")
    .eq("id_lote", decodeURIComponent(id))
    .maybeSingle();
  if (!lote) notFound();
  return (
    <main className="panel">
      <h1>Ficha del lote</h1>
      <TarjetaLote lote={lote} hoy={hoyGranja()} grande />
      <section className="tarjeta">
        <p>Genética: {lote.genetica}</p>
        <p>Ingreso: {lote.fecha_ingreso}</p>
        <p>Aves iniciales: {lote.aves_iniciales}</p>
        <p>Galpón: {lote.galpon || "Sin asignar"}</p>
        <p>Área: {lote.area_m2 ?? "—"} m²</p>
        <p>Proveedor: {lote.proveedor || "—"}</p>
        <p>Peso inicial: {lote.peso_inicial_lb ?? "—"} lb</p>
        <p>Observación: {lote.obs || "—"}</p>
        {perfil.rol === "admin" && (
          <p>Costo de pollitos: {lote.costo_pollito_total ?? "—"}</p>
        )}
      </section>
      {perfil.rol === "admin" && lote.estado === "Activo" && (
        <p>
          <Link href={`/lotes/${encodeURIComponent(id)}/editar`}>Editar</Link>
        </p>
      )}
      <p>
        <Link href="/">Volver</Link>
      </p>
    </main>
  );
}
