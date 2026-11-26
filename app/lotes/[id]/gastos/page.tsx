import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { CATEGORIAS_GASTO } from "@/lib/ventas";
import { Aviso, Boton, CabeceraFormulario, Campo, CampoNumero, Chips, EstadoVacio, Tarjeta } from "@/components/ui";
import { guardarGasto } from "./actions";
import { IdOperacion } from "@/components/ui/IdOperacion";

const usd = (monto: number) => new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" }).format(monto);

export default async function Gastos({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; mensaje?: string; id_operacion?: string }> }) {
  const { supabase } = await exigirUsuario("admin");
  const { id } = await params;
  const query = await searchParams;
  const loteId = decodeURIComponent(id);
  const { data: lote } = await supabase.from("lotes").select("id_lote").eq("id_lote", loteId).maybeSingle();
  if (!lote) notFound();
  const { data: gastos } = await supabase.from("gastos_lote").select("*").eq("id_lote", loteId).order("fecha", { ascending: false });
  const totales = CATEGORIAS_GASTO.map((categoria) => ({ categoria, total: (gastos ?? []).filter((g) => g.categoria === categoria).reduce((a, g) => a + Number(g.monto), 0) })).filter((item) => item.total > 0);
  return <main className="panel"><CabeceraFormulario titulo="Gastos del lote" detalle={loteId} />
    <p><Link href={`/lotes/${encodeURIComponent(id)}/ventas`}>← Volver a ventas</Link></p>
    {query.error && <Aviso>{query.error}</Aviso>}
    {query.mensaje && <Aviso tipo="exito">{query.mensaje}</Aviso>}
    <Tarjeta><h2>Registrar gasto</h2><form action={guardarGasto} className="rejilla-formulario"><input type="hidden" name="id_lote" value={loteId} /><IdOperacion valor={query.id_operacion ?? crypto.randomUUID()} />
      <Chips etiqueta="Categoría" name="categoria" opciones={CATEGORIAS_GASTO} />
      <Campo etiqueta="Descripción"><input name="descripcion" /></Campo>
      <CampoNumero etiqueta="Monto" unidad="USD" name="monto" type="number" min="0.01" step="0.01" required />
      <Chips etiqueta="Estado" name="estado" opciones={["Pagado", "Pendiente"]} />
      <Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={hoyGranja()} required /></Campo>
      <Boton>Guardar y otro</Boton></form></Tarjeta>
    <Tarjeta><h2>Total por categoría</h2>{totales.length === 0 ? <p>Aún no hay gastos registrados.</p> : <ul>{totales.map((item) => <li key={item.categoria}>{item.categoria}: {usd(item.total)}</li>)}</ul>}<p>Total: {usd((gastos ?? []).reduce((a, gasto) => a + Number(gasto.monto), 0))}</p></Tarjeta>
    {gastos?.length ? <div className="rejilla-tarjetas">{gastos.map((gasto) => <Tarjeta key={gasto.id_gasto}><h2>{gasto.categoria}</h2><p>{new Date(`${gasto.fecha}T00:00:00`).toLocaleDateString("es-EC")} · {gasto.estado}</p><p>{gasto.descripcion}</p><strong>{usd(Number(gasto.monto))}</strong></Tarjeta>)}</div> : <EstadoVacio titulo="Sin gastos" detalle="Registra aquí los gastos asociados al lote." />}
  </main>;
}
