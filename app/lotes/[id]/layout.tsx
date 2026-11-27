import { notFound } from "next/navigation";
import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja, tarjetaLote, PARAMETROS_ETAPA } from "@/lib/lotes";
import { BarraLote } from "@/components/ui";
export default async function LayoutLote({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id: rutaId } = await params;
  const id = decodeURIComponent(rutaId);
  const { perfil, supabase } = await exigirUsuario();
  const [{ data: lote }, { data: resumen }, { data: parametrosFilas }] = await Promise.all([
    supabase.from("v_lotes").select("*").eq("id_lote", id).maybeSingle(),
    supabase.from("v_lotes_resumen").select("aves_vivas").eq("id_lote", id).maybeSingle(),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["ETAPA_PREINICIAL_HASTA", "ETAPA_INICIAL_HASTA", "DIAS_FINALIZADOR", "DIAS_OBJETIVO_DEFAULT"]),
  ]);
  if (!lote) notFound();
  const valores = Object.fromEntries((parametrosFilas ?? []).map((fila) => [fila.nombre, Number(fila.valor)]));
  const t = tarjetaLote(lote, hoyGranja(), { bajas: 0, vendidas: 0 }, { preinicialHasta: valores.ETAPA_PREINICIAL_HASTA ?? PARAMETROS_ETAPA.preinicialHasta, inicialHasta: valores.ETAPA_INICIAL_HASTA ?? PARAMETROS_ETAPA.inicialHasta, diasFinalizador: valores.DIAS_FINALIZADOR ?? PARAMETROS_ETAPA.diasFinalizador, diasObjetivoDefault: valores.DIAS_OBJETIVO_DEFAULT ?? PARAMETROS_ETAPA.diasObjetivoDefault });
  const path = `/lotes/${encodeURIComponent(id)}`;
  return <><header className="cabecera-lote"><div><Link href={path} className="codigo-lote">{id}</Link><span>D&iacute;a {t.dia} de {t.diasObjetivo} &middot; {Number(resumen?.aves_vivas ?? t.avesVivas).toLocaleString("es-EC")} aves vivas &middot; {t.etapa}</span></div><Link href="/">Cambiar lote</Link></header><BarraLote id={id} admin={perfil.rol === "admin"} />{children}</>;
}

