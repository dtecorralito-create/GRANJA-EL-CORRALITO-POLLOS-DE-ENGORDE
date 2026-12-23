import { exigirUsuario } from "@/lib/auth";
import { indicadoresComparacion } from "@/lib/reportes-calculos";
import { ExportarComparacion } from "@/components/reportes/ExportarComparacion";

export default async function Informes() {
  const { supabase, perfil } = await exigirUsuario();
  const admin = perfil.rol === "admin";
  const { data: lotes } = await supabase.from("v_lotes").select("id_lote,estado,aves_iniciales").order("fecha_ingreso", { ascending: false });
  const filas = await Promise.all((lotes ?? []).map(async (lote) => {
    const [{ data: resumen }, { data: peso }, { data: entregas }, { data: venta }] = await Promise.all([
      supabase.from("v_lotes_resumen").select("bajas,aves_vivas").eq("id_lote", lote.id_lote).maybeSingle(),
      supabase.from("control_peso").select("peso_prom_lb").eq("id_lote", lote.id_lote).order("fecha", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("v_entregas_alimento").select("cantidad_lb").eq("id_lote", lote.id_lote),
      supabase.from("v_ventas_op").select("aves_vendidas").eq("id_lote", lote.id_lote).eq("estado_venta", "Autorizada"),
    ]);
    const pesoLb = Number(peso?.peso_prom_lb ?? 0);
    return { id: lote.id_lote, estado: lote.estado, aves: lote.aves_iniciales, vivas: Number(resumen?.aves_vivas ?? 0), bajas: Number(resumen?.bajas ?? 0), peso: pesoLb || null, alimento: (entregas ?? []).reduce((s, e) => s + Number(e.cantidad_lb ?? 0), 0), ventas: (venta ?? []).reduce((s, v) => s + Number(v.aves_vendidas ?? 0), 0) };
  }));
  const comparacion = indicadoresComparacion(filas);
  return <main className="space-y-5 p-4 sm:p-6"><header><h1 className="text-xl font-semibold text-slate-950">Informes</h1><p className="text-sm text-slate-600">Comparación productiva de lotes activos y cerrados.</p></header>{comparacion.length ? <><ExportarComparacion filas={comparacion} admin={admin}/><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{comparacion.map((l) => <section key={l.id} className="tarjeta min-w-0 space-y-3 p-4"><div className="flex items-start justify-between gap-2"><h2 className="break-all font-semibold">{l.id}</h2><span className="rounded-full bg-slate-100 px-2 py-1 text-xs">{l.estado}</span></div><dl className="grid grid-cols-2 gap-3 text-sm"><div><dt className="text-slate-500">Aves vivas</dt><dd className="tabular-nums font-semibold">{l.vivas}</dd></div><div><dt className="text-slate-500">Vendidas</dt><dd className="tabular-nums font-semibold">{l.ventas}</dd></div><div><dt className="text-slate-500">Mortalidad</dt><dd className="tabular-nums font-semibold">{l.mortalidadPct.toFixed(2)}%</dd></div><div><dt className="text-slate-500">Viabilidad</dt><dd className="tabular-nums font-semibold">{l.viabilidadPct.toFixed(2)}%</dd></div><div><dt className="text-slate-500">Peso promedio</dt><dd className="tabular-nums font-semibold">{l.peso?.toFixed(2) ?? "—"} lb{l.peso ? ` (${Math.round(l.peso * 453.59237)} g)` : ""}</dd></div><div><dt className="text-slate-500">ICA aproximado</dt><dd className="tabular-nums font-semibold">{l.ica?.toFixed(3) ?? "—"}</dd></div>{admin && <div><dt className="text-slate-500">Alimento entregado</dt><dd className="tabular-nums font-semibold">{l.alimento.toFixed(2)} lb</dd></div>}</dl></section>)}</div><div className="hidden max-w-full overflow-x-auto md:block"><table className="w-full min-w-[620px] text-left text-sm"><thead><tr>{["Lote", "Estado", "Aves vivas", "Vendidas", "Mortalidad", "Peso promedio", "ICA", ...(admin ? ["Alimento (lb)"] : [])].map((x) => <th className="p-2" key={x}>{x}</th>)}</tr></thead><tbody>{comparacion.map((l) => <tr key={l.id} className="border-t"><td className="p-2">{l.id}</td><td className="p-2">{l.estado}</td><td className="p-2 tabular-nums">{l.vivas}</td><td className="p-2 tabular-nums">{l.ventas}</td><td className="p-2 tabular-nums">{l.mortalidadPct.toFixed(2)}%</td><td className="p-2 tabular-nums">{l.peso?.toFixed(2) ?? "—"} lb</td><td className="p-2 tabular-nums">{l.ica?.toFixed(3) ?? "—"}</td>{admin && <td className="p-2 tabular-nums">{l.alimento.toFixed(2)}</td>}</tr>)}</tbody></table></div></> : <p className="tarjeta p-4 text-slate-600">Todavía no hay lotes para comparar.</p>}</main>;
}
