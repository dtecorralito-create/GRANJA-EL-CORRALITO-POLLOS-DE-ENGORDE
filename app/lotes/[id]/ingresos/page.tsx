import { Acordeon } from "@/components/ui/Acordeon";
import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { Aviso, EstadoVacio, Tarjeta } from "@/components/ui";
import { FormularioIngreso } from "@/components/ingresos/FormularioIngreso";
import { ConfirmarBorradoIngreso } from "@/components/ingresos/ConfirmarBorradoIngreso";
import { borrarIngreso, guardarIngreso } from "./actions";

const usd = (monto: number) => new Intl.NumberFormat("es-SV", { style: "currency", currency: "USD" }).format(monto);

export default async function Ingresos({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; mensaje?: string; id_operacion?: string }> }) {
  const { supabase } = await exigirUsuario("admin");
  const { id } = await params;
  const query = await searchParams;
  const loteId = decodeURIComponent(id);
  const { data: lote } = await supabase.from("lotes").select("id_lote").eq("id_lote", loteId).maybeSingle();
  if (!lote) notFound();
  const { data: ingresos } = await supabase.from("ingresos_lote").select("*").eq("id_lote", loteId).order("fecha", { ascending: false });
  const filas = ingresos ?? [];
  const total = filas.reduce((suma, fila) => suma + Number(fila.total), 0);
  const porCobrar = filas.filter((fila) => !fila.pagado).reduce((suma, fila) => suma + Number(fila.total), 0);
  return <main className="panel space-y-4">
    {query.error && <Aviso>{query.error}</Aviso>}{query.mensaje && <Aviso tipo="exito">{query.mensaje}</Aviso>}
    <Tarjeta><h1>Ingresos extra del lote</h1><p className="text-sm text-slate-600">Las ventas de pollo se registran en Ventas. Aquí puedes anotar menudencia, gallinaza y otros.</p>
      <Acordeon titulo="Registrar ingreso" detalle="Menudencia, gallinaza u otros" abierto={Boolean(query.error)}><FormularioIngreso action={guardarIngreso} loteId={loteId} fecha={hoyGranja()} idOperacion={query.id_operacion ?? crypto.randomUUID()} /></Acordeon>
    </Tarjeta>
    <Tarjeta><h2>Resumen de ingresos extra</h2><dl className="grid grid-cols-1 gap-2 sm:grid-cols-2 tabular-nums"><div><dt>Total registrado</dt><dd>{usd(total)}</dd></div><div><dt>Por cobrar</dt><dd>{usd(porCobrar)}</dd></div></dl></Tarjeta>
    {filas.length ? <><div className="hidden overflow-x-auto md:block"><table className="w-full text-left"><thead><tr><th>Fecha</th><th>Tipo</th><th>Detalle</th><th>Cliente</th><th>Estado</th><th>Total</th><th></th></tr></thead><tbody>{filas.map((fila) => <tr key={fila.id_ingreso} className="border-t"><td className="tabular-nums">{new Date(`${fila.fecha}T12:00:00`).toLocaleDateString("es-SV")}</td><td>{fila.tipo}</td><td>{fila.descripcion || "—"}</td><td>{fila.cliente || "—"}</td><td>{fila.pagado ? "Pagado" : "Por cobrar"}</td><td className="tabular-nums">{usd(Number(fila.total))}</td><td><ConfirmarBorradoIngreso action={borrarIngreso} idLote={loteId} idIngreso={fila.id_ingreso} /></td></tr>)}</tbody></table></div>
      <div className="grid gap-3 md:hidden">{filas.map((fila) => <Tarjeta key={fila.id_ingreso}><div className="flex justify-between gap-2"><h2>{fila.tipo}</h2><span>{fila.pagado ? "Pagado" : "Por cobrar"}</span></div><p>{fila.descripcion || "Sin detalle"}</p><p className="text-sm text-slate-600">{new Date(`${fila.fecha}T12:00:00`).toLocaleDateString("es-SV")} · {fila.cliente || "Sin cliente"}</p>{fila.cantidad && <p>{Number(fila.cantidad)} {fila.unidad}</p>}<strong className="tabular-nums">{usd(Number(fila.total))}</strong><ConfirmarBorradoIngreso action={borrarIngreso} idLote={loteId} idIngreso={fila.id_ingreso} /></Tarjeta>)}</div></> : <EstadoVacio titulo="Sin ingresos extra" detalle="Registra menudencia, gallinaza u otros ingresos del lote." />}
  </main>;
}
