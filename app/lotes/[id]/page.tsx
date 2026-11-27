import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { TarjetaLote } from "@/components/TarjetaLote";
import { hoyGranja } from "@/lib/lotes";
import { Tarjeta } from "@/components/ui";
export default async function FichaLote({ params }: { params: Promise<{ id: string }> }) {
 const { id: rutaId } = await params; const id = decodeURIComponent(rutaId); const { perfil, supabase } = await exigirUsuario();
 const [{ data: lote }, { data: resumen }] = await Promise.all([supabase.from("v_lotes").select("*").eq("id_lote", id).maybeSingle(), supabase.from("v_lotes_resumen").select("bajas,vendidas,aves_vivas").eq("id_lote", id).maybeSingle()]);
 if (!lote) return <main className="panel"><h1>Lote no encontrado</h1><Link href="/">Volver al inicio</Link></main>;
 const conteos = { bajas: Number(resumen?.bajas ?? 0), vendidas: Number(resumen?.vendidas ?? 0) }; const base = `/lotes/${encodeURIComponent(id)}`;
 return <main className="panel"><TarjetaLote lote={lote} hoy={hoyGranja()} grande ocultarCodigo conteos={conteos} /><section className="accesos-lote" aria-label="Accesos del lote"><h2>Accesos rápidos</h2><div className="rejilla-accesos">{[{ n:"Peso semanal", h:`${base}/control/pesos`, i:"\u2696\ufe0f" },{ n:"Pesaje preventa",h:`${base}/control/preventa`,i:"\u{1F414}" },{ n:"Alimentación",h:`${base}/control/alimentacion`,i:"\u{1F33E}" },{ n:"Mortalidad",h:`${base}/control/mortalidad`,i:"\u{1F4CB}" },{ n:"Ventas",h:`${base}/ventas`,i:"\u{1F6D2}" },{ n:"Gastos",h:`${base}/gastos`,i:"\u{1F9FE}",admin:true },{ n:"Ingresos",h:`${base}/ingresos`,i:"\u{1F4B5}",admin:true },{ n:"Gestión",h:`${base}/gestion`,i:"\u{1F5C2}\ufe0f" }].filter(x=>!x.admin||perfil.rol==="admin").map(x=><Link className="acceso-grande" key={x.n} href={x.h}><span>{x.i}</span><strong>{x.n}</strong><span aria-hidden="true">?</span></Link>)}</div></section><Tarjeta><h2>Datos del lote</h2><dl className="detalle-lista"><div><dt>Genética</dt><dd>{lote.genetica}</dd></div><div><dt>Fecha de ingreso</dt><dd>{new Date(`${lote.fecha_ingreso}T00:00:00`).toLocaleDateString("es-EC")}</dd></div><div><dt>Aves iniciales</dt><dd>{lote.aves_iniciales.toLocaleString("es-EC")}</dd></div><div><dt>Galpón</dt><dd>{lote.galpon || "Sin asignar"}</dd></div>{perfil.rol === "admin" && <div><dt>Costo de pollitos</dt><dd>${Number(lote.costo_pollito_total ?? 0).toFixed(2)}</dd></div>}</dl></Tarjeta></main>;
}

