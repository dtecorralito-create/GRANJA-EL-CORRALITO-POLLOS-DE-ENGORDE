import { notFound } from "next/navigation";
import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { ShoppingCart, ClipboardList, HeartPulse, Scale, Receipt } from "lucide-react";
import { NavLoteMovil } from "@/components/lote/NavLoteMovil";

export default async function LayoutLote({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id: rutaId } = await params;
  const id = decodeURIComponent(rutaId);
  const { perfil, supabase } = await exigirUsuario();
  const { data: lote } = await supabase.from("v_lotes").select("id_lote,genetica,estado").eq("id_lote", id).maybeSingle();
  if (!lote) notFound();
  const path = `/lotes/${encodeURIComponent(id)}`;
  const admin = perfil.rol === "admin";
  const atajos = [
    { n: "Diario", h: `${path}/control/diario`, I: ClipboardList },
    { n: "Bajas", h: `${path}/control/mortalidad`, I: HeartPulse },
    { n: "Pesar", h: `${path}/control/pesos`, I: Scale },
    { n: "Vender", h: `${path}/ventas`, I: ShoppingCart },
    ...(admin ? [{ n: "Gasto", h: `${path}/gastos`, I: Receipt }] : []),
  ];
  return (
    <div className="lote-pagina">
      {/* Computadora: cabecera completa y atajos (las secciones están en el menú lateral). */}
      <div className="hidden lg:block">
        <header className="cabecera-lote">
          <div>
            <Link href={path} className="codigo-lote">{id}</Link>
            <span>Raza: {lote.genetica} <b className="estado-lote">{lote.estado}</b></span>
          </div>
          <div className="lote-acciones">
            {admin && <Link className="boton boton-secundario" href={`${path}/editar`}>Editar lote</Link>}
            <Link className="boton boton-primario" href={`${path}/control/diario`}>Registrar diario</Link>
          </div>
        </header>
        <nav className="lote-atajos lote-atajos-escritorio" aria-label="Atajos del lote">
          {atajos.map(({ n, h, I }) => (
            <Link className="lote-atajo" key={n} href={h}>
              <span className="lote-atajo-icono"><I size={22} /></span>
              <span>{n}</span>
            </Link>
          ))}
        </nav>
      </div>
      {/* Celular: pantalla de accesos en la ficha; barra corta con "volver" en las secciones. */}
      <NavLoteMovil id={id} genetica={lote.genetica} estado={lote.estado} admin={admin} />
      {children}
    </div>
  );
}
