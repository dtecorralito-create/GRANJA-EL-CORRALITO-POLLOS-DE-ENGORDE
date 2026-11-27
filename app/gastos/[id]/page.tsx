import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { Tarjeta } from "@/components/ui";
export default async function DetalleCompartido({params}:{params:Promise<{id:string}>}) { const {supabase}=await exigirUsuario("admin"); const {id}=await params; const [{data:gasto},{data:reparto}]=await Promise.all([supabase.from("gastos_compartidos").select("*").eq("id_gasto_compartido",id).maybeSingle(),supabase.from("gastos_lote").select("id_lote,monto").eq("id_gasto_compartido",id)]); if(!gasto) notFound(); return <main className="panel"><Tarjeta><h1>{gasto.descripcion}</h1><p>{gasto.fecha} · {gasto.categoria} · ${Number(gasto.monto).toFixed(2)}</p><h2>Reparto entre {(reparto??[]).length} lotes</h2>{(reparto??[]).map((r)=><p key={r.id_lote} className="tabular-nums">{r.id_lote}: ${Number(r.monto).toFixed(2)}</p>)}</Tarjeta></main>; }

