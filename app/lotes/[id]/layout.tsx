import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { NavLoteMovil } from "@/components/lote/NavLoteMovil";

export default async function LayoutLote({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id: rutaId } = await params;
  const id = decodeURIComponent(rutaId);
  const { perfil, supabase } = await exigirUsuario();
  const { data: lote } = await supabase.from("v_lotes").select("id_lote,genetica,estado").eq("id_lote", id).maybeSingle();
  if (!lote) notFound();
  return (
    <div className="lote-pagina">
      {/* Igual en celular y computadora: accesos agrupados en la ficha y barra corta con "volver" en cada sección.
          En computadora, las secciones del lote también están en el menú lateral. */}
      <NavLoteMovil id={id} genetica={lote.genetica} estado={lote.estado} admin={perfil.rol === "admin"} />
      {children}
    </div>
  );
}
