import { exigirUsuario } from "@/lib/auth";
import { Tarjeta } from "@/components/ui";
export default async function Ingresos() { await exigirUsuario("admin"); return <main className="panel"><Tarjeta><h1>Ingresos del lote</h1><p>Esta pantalla llega en la Ola B.</p></Tarjeta></main>; }
