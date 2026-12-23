import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { cargarCuadres, cargarVentas, prepararLista } from "@/lib/cargar-ventas";
import { dineroDelLote } from "@/lib/cuadre";
import { etiquetaGalpon } from "@/lib/resumen-lote";
import { estadosVenta, filtrarVentas, totalesVentas } from "@/lib/ventas-lista";
import { CuadreLote } from "@/components/venta/CuadreLote";
import { Aviso, EstadoVacio, Pestanas } from "@/components/ui";
import { FormularioVenta, type VentaInicial } from "@/components/venta/formulario";
import { ListaVentas } from "@/components/venta/lista-ventas";
import { SelectorLoteVenta, type OpcionLoteVenta } from "@/components/venta/selector-lote";
import { crearVenta } from "./actions";

export default async function Ventas({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ filtro?: string; tipo?: string; mensaje?: string; error?: string; id_operacion?: string; nueva?: string; copia?: string }> }) {
  const { supabase, perfil } = await exigirUsuario();
  const { id } = await params;
  const loteId = decodeURIComponent(id);
  const { filtro = "Todas", tipo = "Todos", mensaje, error, id_operacion, nueva, copia } = await searchParams;
  const { data: lote } = await supabase.from("v_lotes").select("id_lote,estado,galpon,aves_iniciales").eq("id_lote", loteId).maybeSingle();
  if (!lote) notFound();
  const admin = perfil.rol === "admin";
  const [{ ventas, fallo }, { data: muestra }, precioDefault, { data: lotesActivos }, { data: conteos, error: errorConteos }, { cuadres, fallo: falloCuadres }] = await Promise.all([
    cargarVentas(supabase, admin, loteId),
    supabase.from("pesaje_individual").select("peso_vivo_lb").eq("id_lote", loteId).is("lote_faena", null).eq("es_outlier", false),
    admin ? supabase.from("parametros").select("valor").eq("nombre", "PRECIO_LB_DEFAULT").maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("v_lotes").select("id_lote,fecha_ingreso,estado").eq("estado", "Activo"),
    supabase.from("v_lotes_resumen").select("id_lote,bajas,vendidas,aves_vivas"),
    cargarCuadres(supabase, [loteId]),
  ]);
  const opcionesLote: OpcionLoteVenta[] = (lotesActivos ?? []).map((l) => ({ id: l.id_lote, codigo: l.id_lote, dia: Math.max(1, Math.floor((Date.now() - new Date(`${l.fecha_ingreso}T12:00:00`).getTime()) / 86400000) + 1), avesVivas: Number(conteos?.find((c) => c.id_lote === l.id_lote)?.aves_vivas ?? 0) }));
  const promedio = muestra?.length ? muestra.reduce((s, p) => s + Number(p.peso_vivo_lb), 0) / muestra.length : null;
  const { filas: rows, fallo: falloPagos } = await prepararLista(supabase, admin, filtrarVentas(ventas, { tipo, estado: filtro }));
  // Totales por tipo de producto (sin anuladas).
  const totalTipo = (t: string) => totalesVentas(filtrarVentas(ventas, { tipo: t }));
  const conteo = conteos?.find((c) => c.id_lote === loteId);
  const nn = (x: unknown) => Number(x ?? 0) || 0;
  const usd = (x: number) => new Intl.NumberFormat("es-SV", { style: "currency", currency: "USD" }).format(x);
  const hrefTipo = (t: string) => `/lotes/${encodeURIComponent(id)}/ventas?filtro=${encodeURIComponent(filtro)}&tipo=${encodeURIComponent(t)}`;
  // Corregir: precarga el formulario con los datos de la venta anulada.
  const original = admin && copia ? ventas.find((v) => v.id_venta === copia) as (Record<string, unknown> & { id_venta: string }) | undefined : undefined;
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
    {(fallo || errorConteos || falloCuadres || falloPagos) && <Aviso>No se pudieron cargar todos los datos de las ventas. Revisa tu conexión y vuelve a intentar.</Aviso>}
    {!fallo && !errorConteos && !falloCuadres && <section aria-labelledby="titulo-cuadre" className="my-4 max-w-2xl"><h2 id="titulo-cuadre" className="mb-3 text-xl font-bold">Cuadre del lote</h2><CuadreLote admin={admin} datos={{ id: loteId, nombre: etiquetaGalpon(lote.galpon), iniciales: nn(lote.aves_iniciales), bajas: nn(conteo?.bajas), vendidas: nn(conteo?.vendidas), vivas: nn(conteo?.aves_vivas), ventas: dineroDelLote(ventas, loteId), cuadres }} /></section>}
    <div className="my-3 grid grid-cols-1 gap-2 sm:grid-cols-3">{(["Todos", "Vivo", "Procesado"] as const).map((t) => { const x = totalTipo(t); const activo = tipo === t; return <Link key={t} href={hrefTipo(t)} aria-current={activo ? "page" : undefined} className={`rounded-xl border p-3 ${activo ? "border-emerald-600 bg-emerald-50 ring-2 ring-emerald-600" : "border-gray-200 bg-card"}`}><p className="font-semibold text-gray-900">{t === "Todos" ? "Todas las ventas" : t === "Vivo" ? "🐔 Pollo vivo" : "🔪 Procesado"}</p><p className="text-sm tabular-nums text-gray-700">{x.ventas} ventas · {x.aves} aves{admin ? ` · ${x.libras.toFixed(2)} lb · ${usd(x.total)}` : ""}</p></Link>; })}</div>
    <Pestanas activa={filtro} enlaces={estadosVenta(admin).map((nombre) => ({ nombre, href: `/lotes/${encodeURIComponent(id)}/ventas?filtro=${encodeURIComponent(nombre)}&tipo=${encodeURIComponent(tipo)}` }))} />
    {rows.length === 0 ? <EstadoVacio titulo="Sin ventas" detalle="Las ventas del lote aparecerán aquí." /> : <ListaVentas ventas={rows} loteId={loteId} admin={admin} puedeAutorizar={Boolean(perfil.es_super)} fecha={hoyGranja()} />}
  </main>;
}
