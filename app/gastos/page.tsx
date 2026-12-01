import { Acordeon } from "@/components/ui/Acordeon";
﻿import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { Tarjeta, Aviso } from "@/components/ui";
import { GraficaEgresos } from "@/components/egresos/GraficaEgresos";
import { FormularioGastoCompartido } from "@/components/egresos/FormularioGastoCompartido";
import { agruparEgresosPorCategoria } from "@/lib/dgasto-calculos";
import { registrarGastoCompartido, borrarGastoCompartido } from "./actions";
export default async function GastosGenerales({searchParams}:{searchParams:Promise<{error?:string;mensaje?:string;id_operacion?:string;lote?:string;desde?:string;hasta?:string}>}) {
 const {supabase}=await exigirUsuario("admin"); const q=await searchParams; const [{data:lotes},{data:gastos},{data:compartidos},{data:entregas},{data:sanidad}]=await Promise.all([supabase.from("v_lotes_resumen").select("id_lote,aves_vivas").gt("aves_vivas",0),supabase.from("gastos_lote").select("id_lote,categoria,monto,fecha,id_gasto_compartido"),supabase.from("gastos_compartidos").select("*").order("fecha",{ascending:false}),supabase.from("v_entregas_alimento").select("id_lote,fecha,cantidad_lb,costo_lb"),supabase.from("v_sanidad_admin").select("id_lote,fecha,monto_usd")]);
 const coincide=(fila:{id_lote:string;fecha:string})=>(!q.lote||fila.id_lote===q.lote)&&(!q.desde||fila.fecha>=q.desde)&&(!q.hasta||fila.fecha<=q.hasta);
 const datos=agruparEgresosPorCategoria([...(gastos??[]).filter(coincide).map((r)=>({categoria:r.categoria,monto:Number(r.monto)})),...(entregas??[]).filter(coincide).map((r)=>({categoria:"Alimento",monto:Number(r.cantidad_lb)*Number(r.costo_lb??0)})),...(sanidad??[]).filter(coincide).map((r)=>({categoria:"Sanidad",monto:Number(r.monto_usd??0)}))]);
 return <main className="panel space-y-4"><h1>Gastos generales</h1>{q.error&&<Aviso>{q.error}</Aviso>}{q.mensaje&&<Aviso tipo="exito">{q.mensaje}</Aviso>}<Acordeon titulo="Registrar compra compartida" detalle="Se registra una vez y se reparte entre los lotes activos" abierto={Boolean(q.error)}><FormularioGastoCompartido action={registrarGastoCompartido} lotes={(lotes??[]).map((l)=>({id_lote:l.id_lote,aves_vivas:Number(l.aves_vivas)}))} fecha={hoyGranja()} idOperacion={q.id_operacion??crypto.randomUUID()}/></Acordeon><Tarjeta><h2>Egresos por categoría</h2><GraficaEgresos datos={datos}/></Tarjeta><Tarjeta><h2>Compras compartidas</h2>{(compartidos??[]).map((g)=><article key={g.id_gasto_compartido} className="flex flex-wrap items-center justify-between gap-2 border-t py-3"><div><strong>{g.descripcion}</strong><p className="text-sm text-slate-600">{g.fecha} · {g.categoria} · ${Number(g.monto).toFixed(2)}</p><Link href={`/gastos/${g.id_gasto_compartido}`}>Ver detalle del reparto</Link></div><form action={borrarGastoCompartido}><input type="hidden" name="id_gasto_compartido" value={g.id_gasto_compartido}/><button className="boton boton-secundario min-h-12">Eliminar</button></form></article>)}</Tarjeta></main>;
}

