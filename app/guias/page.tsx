import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { edadLote, hoyGranja } from "@/lib/lotes";
import { GUIA_ENFERMEDADES, GUIAS_ETAPAS, GUIA_HIGIENE, GUIA_RECOMENDACIONES } from "@/lib/herramientas-guias";

export default async function PaginaGuias({ searchParams }: { searchParams: Promise<{ lote?: string }> }) {
  const { supabase } = await exigirUsuario();
  const parametros = await searchParams;
  const loteId = parametros.lote;
  const { data: lote } = loteId ? await supabase.from("lotes").select("id_lote,fecha_ingreso").eq("id_lote", loteId).maybeSingle() : { data: null };
  const diaActual = lote ? edadLote(lote.fecha_ingreso, hoyGranja()) : undefined;
  return <main className="mx-auto max-w-5xl space-y-6 p-4 pb-24 sm:p-8">
    <header><h1 className="text-2xl font-semibold text-slate-900">Guías de manejo y enfermedades</h1><p className="mt-1 text-slate-600">Orientación práctica por etapa. Ante síntomas o dudas de medicación, consulta al veterinario.</p>{lote && <p className="mt-2 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-sm text-emerald-800">Lote {lote.id_lote} · día {diaActual}</p>}</header>
    <section className="space-y-3"><h2 className="text-lg font-semibold">Manejo por etapas</h2><div className="grid gap-3 md:grid-cols-2">{GUIAS_ETAPAS.map((etapa) => <article className={`tarjeta p-4 ${diaActual !== undefined && diaActual >= etapa.desde && diaActual <= etapa.hasta ? "ring-2 ring-emerald-500" : ""}`} key={etapa.titulo}><h3 className="font-semibold text-slate-900">{etapa.titulo}</h3><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">{etapa.puntos.map((punto) => <li key={punto}>{punto}</li>)}</ul></article>)}</div></section>
    <section className="space-y-3"><h2 className="text-lg font-semibold">Enfermedades y problemas comunes</h2><div className="grid gap-3 md:grid-cols-2">{GUIA_ENFERMEDADES.map((item) => <article className="tarjeta space-y-2 p-4" key={item.nombre}><h3 className="font-semibold text-slate-900">{item.nombre}</h3><p className="text-sm text-slate-700"><strong>Señales:</strong> {item.senales}</p><p className="text-sm text-slate-700"><strong>Posibles causas:</strong> {item.causa}</p><p className="text-sm text-slate-700"><strong>Qué hacer:</strong> {item.queHacer}</p></article>)}</div></section>
    <section className="grid gap-4 md:grid-cols-2"><article className="tarjeta p-4"><h2 className="font-semibold">Higiene diaria</h2><ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">{GUIA_HIGIENE.map((punto) => <li key={punto}>{punto}</li>)}</ul></article><article className="tarjeta p-4"><h2 className="font-semibold">Buenas prácticas</h2>{GUIA_RECOMENDACIONES.map((grupo) => <div className="mt-3" key={grupo.grupo}><h3 className="text-sm font-medium">{grupo.grupo}</h3><ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">{grupo.puntos.map((punto) => <li key={punto}>{punto}</li>)}</ul></div>)}</article></section>
    <Link className="inline-flex min-h-12 items-center rounded-lg bg-neutral-900 px-5 font-medium text-white" href={lote ? `/lotes/${encodeURIComponent(lote.id_lote)}/control` : "/lotes"}>Ir al control del lote</Link>
  </main>;
}
