import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { EstadoVacio } from "@/components/ui";
export default async function Registros() {
 const { supabase } = await exigirUsuario();
 const { data: lote } = await supabase.from("v_lotes").select("id_lote").eq("estado", "Activo").order("fecha_ingreso", { ascending: false }).limit(1).maybeSingle();
 if (!lote) return <main className="panel"><h1>Registros</h1><EstadoVacio titulo="Selecciona un lote activo" detalle="Crea o activa un lote para registrar bajas, pesos y alimento."/><Link className="boton boton-primario" href="/">Ver lotes</Link></main>;
 const base = `/lotes/${encodeURIComponent(lote.id_lote)}`;
 const accesos = [{ titulo: "Bajas", detalle: "Registrar mortalidad", ruta: `${base}/control/mortalidad` }, { titulo: "Peso semanal", detalle: "Registrar muestra de peso", ruta: `${base}/control/pesos` }, { titulo: "Alimentaci?n", detalle: "Registrar alimento", ruta: `${base}/control/alimentacion` }, { titulo: "Pesaje preventa", detalle: "Registrar peso ave por ave", ruta: `${base}/control/preventa` }];
 return <main className="panel"><h1>Registros</h1><p>Accesos directos al lote activo: <strong>{lote.id_lote}</strong></p><div className="rejilla-accesos">{accesos.map((x) => <Link className="acceso-grande" href={x.ruta} key={x.titulo}><strong>{x.titulo}</strong><span>{x.detalle}</span><span aria-hidden="true">?</span></Link>)}</div></main>;
}
