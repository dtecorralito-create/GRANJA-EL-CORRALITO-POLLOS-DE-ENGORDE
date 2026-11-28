import { notFound } from "next/navigation";
import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { ShoppingCart, Wallet, TrendingUp, ChartNoAxesCombined, FolderKanban } from "lucide-react";
export default async function LayoutLote({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
 const { id: rutaId } = await params; const id = decodeURIComponent(rutaId); const { perfil, supabase } = await exigirUsuario();
 const { data: lote } = await supabase.from("v_lotes").select("id_lote,genetica,estado").eq("id_lote",id).maybeSingle();
 if (!lote) notFound(); const path=`/lotes/${encodeURIComponent(id)}`;
 const tabs=[{n:"Ventas",h:`${path}/ventas`,I:ShoppingCart},...(perfil.rol==="admin"?[{n:"Gastos",h:`${path}/gastos`,I:Wallet},{n:"Ingresos",h:`${path}/ingresos`,I:TrendingUp}]:[]),{n:"Control",h:`${path}/control/pesos`,I:ChartNoAxesCombined},{n:"Gestión",h:`${path}/gestion`,I:FolderKanban}];
 return <><header className="cabecera-lote"><div><Link href={path} className="codigo-lote">{id}</Link><span>Raza: {lote.genetica} <b className="estado-lote">{lote.estado}</b></span></div><div className="lote-acciones">{perfil.rol==="admin"&&<Link className="boton boton-secundario" href={`${path}/editar`}>Editar lote</Link>}<Link className="boton boton-primario" href={`${path}/control/diario`}>Registrar diario</Link></div></header><nav className="lote-mobile-tabs" aria-label="Secciones del lote">{tabs.map(({n,h,I})=><Link key={n} href={h}><I size={18}/><span>{n}</span></Link>)}</nav>{children}</>;
}

