import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { saldoVenta, estadoPago } from "@/lib/ventas";
import { Aviso, EstadoVacio, Pestanas } from "@/components/ui";
import { FormularioVenta, type VentaInicial } from "@/components/venta/formulario";
import { ListaVentas, type VentaLista } from "@/components/venta/lista-ventas";
import { SelectorLoteVenta, type OpcionLoteVenta } from "@/components/venta/selector-lote";
import { crearVenta } from "./actions";

export default async function Ventas({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ filtro?: string; tipo?: string; mensaje?: string; error?: string; id_operacion?: string; nueva?: string; copia?: string }> }) {
  const { supabase, perfil } = await exigirUsuario();
  const { id } = await params;
  const loteId = decodeURIComponent(id);
  const { filtro = "Todas", tipo = "Todos", mensaje, error, id_operacion, nueva, copia } = await searchParams;
  const { data: lote } = await supabase.from("lotes").select("id_lote,estado").eq("id_lote", loteId).maybeSingle();
  if (!lote) notFound();
  const admin = perfil.rol === "admin";
  const [{ data: ventas }, { data: muestra }, precioDefault, { data: lotesActivos }, { data: conteos }] = await Promise.all([
    supabase.from(admin ? "v_ventas_admin" : "v_ventas_op").select("*").eq("id_lote", loteId).order("fecha", { ascending: false }),
    supabase.from("pesaje_individual").select("peso_vivo_lb").eq("id_lote", loteId).is("lote_faena", null).eq("es_outlier", false),
    admin ? supabase.from("parametros").select("valor").eq("nombre", "PRECIO_LB_DEFAULT").maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("v_lotes").select("id_lote,fecha_ingreso,estado").eq("estado", "Activo"),
    supabase.from("v_lotes_resumen").select("id_lote,aves_vivas"),
  ]);
  const opcionesLote: OpcionLoteVenta[] = (lotesActivos ?? []).map((l) => ({ id: l.id_lote, codigo: l.id_lote, dia: Math.max(1, Math.floor((Date.now() - new Date(`${l.fecha_ingreso}T12:00:00`).getTime()) / 86400000) + 1), avesVivas: Number(conteos?.find((c) => c.id_lote === l.id_lote)?.aves_vivas ?? 0) }));
  const ventaIds = (ventas ?? []).map((v) => v.id_venta);
  const { data: pagos } = admin && ventaIds.length ? await supabase.from("pagos_venta").select("id_venta,monto,fecha,forma_pago").in("id_venta", ventaIds) : { data: [] };
  const promedio = muestra?.length ? muestra.reduce((s, p) => s + Number(p.peso_vivo_lb), 0) / muestra.length : null;
  const rows = (ventas ?? []).map((venta) => {
    const pagosVenta = (pagos ?? []).filter((p) => p.id_venta === venta.id_venta);
    const saldo = admin ? saldoVenta(Number(venta.ingreso_usd ?? 0), pagosVenta.map((p) => Number(p.monto))) : null;
    const pago = admin ? estadoPago(Number(venta.ingreso_usd ?? 0), pagosVenta.map((p) => Number(p.monto))) : null;
    return { ...venta, saldo, pago, pagos: pagosVenta.map((p) => ({ monto: Number(p.monto), fecha: p.fecha, forma_pago: p.forma_pago })) } as VentaLista;
  }).filter((v) => tipo === "Todos" || (v.tipo_producto ?? "Vivo") === tipo).filter((v) => filtro === "Todas" || (filtro === "Por autorizar" && v.estado_venta === "Progreso") || (filtro === "Por entregar" && !v.entregado && v.estado_venta !== "Anulada") || (filtro === "Deben" && v.pago === "Debe") || (filtro === "Pagadas" && v.pago === "Pagada"));
  // Totales por tipo de producto (sin anuladas).
  const validas = (ventas ?? []).filter((v) => v.estado_venta !== "Anulada") as { tipo_producto?: string | null; aves_vendidas: number; peso_pesado_lb?: number | null; ingreso_usd?: number | null }[];
  const totalTipo = (t: string) => {
    const l = validas.filter((v) => t === "Todos" || (v.tipo_producto ?? "Vivo") === t);
    return { ventas: l.length, aves: l.reduce((s, v) => s + Number(v.aves_vendidas), 0), libras: l.reduce((s, v) => s + Number(v.peso_pesado_lb ?? 0), 0), total: l.reduce((s, v) => s + Number(v.ingreso_usd ?? 0), 0) };
  };
  const usd = (x: number) => new Intl.NumberFormat("es-SV", { style: "currency", currency: "USD" }).format(x);
  const hrefTipo = (t: string) => `/lotes/${encodeURIComponent(id)}/ventas?filtro=${encodeURIComponent(filtro)}&tipo=${encodeURIComponent(t)}`;
  // Corregir: precarga el formulario con los datos de la venta anulada.
  const original = admin && copia ? (ventas ?? []).find((v) => v.id_venta === copia) as (Record<string, unknown> & { id_venta: string }) | undefined : undefined;
  const nn = (x: unknown) => Number(x ?? 0) || 0;
  const inicial: VentaInicial | null = original ? (() => {
    const pesoLb = nn(original.peso_pesado_lb); const envio = nn(original.envio_usd); const precioLb = nn(original.precio_usd_lb);
    const producto = Math.round((nn(original.ingreso_usd) - envio) * 100) / 100;
    const lista = Array.isArray(original.pesos_json) ? (original.pesos_json as unknown[]).map(Number).filter((v) => v > 0) : [];
    const aves = nn(original.aves_vendidas);
    return { origen: original.id_venta, tipo: original.tipo_producto === "Procesado" ? "Procesado" : "Vivo", fecha: String(original.fecha ?? hoyGranja()), cliente: original.cliente && original.cliente !== "Consumidor final" ? String(original.cliente) : "",
      aves, pesoLb, pesosLb: lista, vivoAveLb: nn(original.peso_vivo_ref_lb) > 0 && aves > 0 ? nn(original.peso_vivo_ref_lb) / aves : null,
      precioLb, importe: Math.abs(Math.round(pesoLb * precioLb * 100) / 100 - producto) > 0.009 ? producto : null, envio,
      formaPago: String(original.forma_pago ?? "Efectivo"), telefono: String(original.telefono ?? ""), lugar: String(original.lugar_entrega ?? ""), obs: String(original.obs ?? ""), entregado: Boolean(original.entregado) };
  })() : null;
  const formulario = lote.estado === "Activo" ? <FormularioVenta key={inicial?.origen ?? "nueva"} inicial={inicial} action={crearVenta} loteId={loteId} admin={admin} fecha={hoyGranja()} idOperacion={id_operacion ?? crypto.randomUUID()} promedioPreventa={promedio} {...(admin ? { precioInicial: Number(precioDefault?.data?.valor ?? 0) } : {})} /> : undefined;
  return <main className="panel">
    <h1>Ventas del lote</h1>
    <SelectorLoteVenta lotes={opcionesLote} seleccionado={loteId} destino="lote" />
    {error && <Aviso>{error}</Aviso>}{mensaje && <Aviso tipo="exito">{mensaje}</Aviso>}
    {formulario && <ListaVentas ventas={[]} loteId={loteId} admin={admin} fecha={hoyGranja()} formulario={formulario} iniciarNueva={nueva === "1"} />}
    <div className="my-3 grid grid-cols-1 gap-2 sm:grid-cols-3">{(["Todos", "Vivo", "Procesado"] as const).map((t) => { const x = totalTipo(t); const activo = tipo === t; return <Link key={t} href={hrefTipo(t)} aria-current={activo ? "page" : undefined} className={`rounded-xl border p-3 ${activo ? "border-emerald-600 bg-emerald-50 ring-2 ring-emerald-600" : "border-gray-200 bg-white"}`}><p className="font-semibold text-gray-900">{t === "Todos" ? "Todas las ventas" : t === "Vivo" ? "🐔 Pollo vivo" : "🔪 Procesado"}</p><p className="text-sm tabular-nums text-gray-700">{x.ventas} ventas · {x.aves} aves{admin ? ` · ${x.libras.toFixed(2)} lb · ${usd(x.total)}` : ""}</p></Link>; })}</div>
    <Pestanas activa={filtro} enlaces={(admin ? ["Todas", "Por autorizar", "Por entregar", "Deben", "Pagadas"] : ["Todas", "Por entregar"]).map((nombre) => ({ nombre, href: `/lotes/${encodeURIComponent(id)}/ventas?filtro=${encodeURIComponent(nombre)}&tipo=${encodeURIComponent(tipo)}` }))} />
    {rows.length === 0 ? <EstadoVacio titulo="Sin ventas" detalle="Las ventas del lote aparecerán aquí." /> : <ListaVentas ventas={rows} loteId={loteId} admin={admin} puedeAutorizar={Boolean(perfil.es_super)} fecha={hoyGranja()} />}
  </main>;
}
