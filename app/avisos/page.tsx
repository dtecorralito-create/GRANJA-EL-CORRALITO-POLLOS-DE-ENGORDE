import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { consumoEnDia, type FilaCurva } from "@/lib/herramientas-calculos";
import { generarAvisos } from "@/lib/herramientas-avisos";

export default async function PaginaAvisos() {
  const { supabase, perfil } = await exigirUsuario();
  const hoy = hoyGranja();
  const [{ data: lotesRaw }, { data: bajasRaw }, { data: pesosRaw }, { data: sanidadRaw }, { data: retirosRaw }, { data: bodegaRaw }, { data: curvaRaw }, { data: parametrosRaw }] = await Promise.all([
    supabase.from("lotes").select("id_lote,fecha_ingreso,dias_objetivo,aves_iniciales,genetica").eq("estado", "Activo"),
    supabase.from("bajas").select("id_lote,fecha,num_ave").eq("fecha", hoy),
    supabase.from("control_peso").select("id_lote,fecha").order("fecha"),
    supabase.from("sanidad").select("id_lote,fecha,producto,hora,duracion_dias").eq("fecha", hoy),
    supabase.from("v_retiro_sanitario").select("id_lote,fecha_fin_retiro,producto"),
    supabase.from("v_bodega_alimento").select("saldo_lb"),
    supabase.from("tabla_referencia").select("genetica,edad_dias,consumo_dia_lb"),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["EDAD_INGRESO_DIAS", "ALIMENTO_DIAS_MIN"]),
  ]);
  const parametros = new Map((parametrosRaw ?? []).map((fila) => [fila.nombre, Number(fila.valor)]));
  const lotes = await Promise.all((lotesRaw ?? []).map(async (lote) => {
    const { data: vivas } = await supabase.rpc("aves_vivas", { p_id_lote: lote.id_lote });
    const fechaSacrificio = new Date(`${lote.fecha_ingreso}T00:00:00Z`);
    fechaSacrificio.setUTCDate(fechaSacrificio.getUTCDate() + (lote.dias_objetivo ?? 45) - 1);
    return { id: lote.id_lote, fechaSacrificio: fechaSacrificio.toISOString().slice(0, 10), vivos: Number(vivas ?? lote.aves_iniciales) };
  }));
  const consumo = lotes.reduce((suma, lote) => {
    const original = (lotesRaw ?? []).find((item) => item.id_lote === lote.id);
    const edad = original ? Math.max(0, Math.floor((Date.parse(`${hoy}T00:00:00Z`) - Date.parse(`${original.fecha_ingreso}T00:00:00Z`)) / 86400000) + (parametros.get("EDAD_INGRESO_DIAS") || 1)) : 1;
    const raza = original ? original.genetica : "";
    return suma + consumoEnDia((curvaRaw ?? []) as FilaCurva[], raza, edad) * lote.vivos;
  }, 0);
  let cobrosPendientes: { id_lote: string; id_venta: string; saldo: number }[] = [];
  if (perfil.rol === "admin") {
    const { data: ventas } = await supabase.from("v_ventas_admin").select("id_venta,id_lote,ingreso_usd,estado_venta").eq("estado_venta", "Autorizada");
    const ids = (ventas ?? []).map((venta) => venta.id_venta);
    const { data: pagos } = ids.length ? await supabase.from("pagos_venta").select("id_venta,monto").in("id_venta", ids) : { data: [] };
    cobrosPendientes = (ventas ?? []).map((venta) => ({ id_lote: venta.id_lote, id_venta: venta.id_venta, saldo: Math.max(0, Number(venta.ingreso_usd) - (pagos ?? []).filter((pago) => pago.id_venta === venta.id_venta).reduce((total, pago) => total + Number(pago.monto), 0)) })).filter((venta) => venta.saldo > 0);
  }
  const avisos = generarAvisos({ hoy, lotes, bajasHoy: (bajasRaw ?? []).reduce<{ id_lote: string; cantidad: number }[]>((lista, baja) => { const existente = lista.find((item) => item.id_lote === baja.id_lote); if (existente) existente.cantidad += 1; else lista.push({ id_lote: baja.id_lote, cantidad: 1 }); return lista; }, []), pesajes: pesosRaw ?? [], tratamientosHoy: (sanidadRaw ?? []).map((fila) => ({ id_lote: fila.id_lote, producto: fila.producto, hora: fila.hora })), retiros: retirosRaw ?? [], saldoAlimentoLb: (bodegaRaw ?? []).reduce((total, fila) => total + Number(fila.saldo_lb ?? 0), 0), consumoDiarioLb: consumo, diasMinimoAlimento: parametros.get("ALIMENTO_DIAS_MIN") || 3, cobrosPendientes });
  const color = { alta: "border-rose-200 bg-rose-50", media: "border-amber-200 bg-amber-50", info: "border-sky-200 bg-sky-50" };
  return <main className="mx-auto max-w-4xl space-y-5 p-4 pb-24 sm:p-8"><header><h1 className="text-2xl font-semibold text-slate-900">Avisos</h1><p className="mt-1 text-slate-600">Atención calculada con los registros de lotes y bodega.</p></header>
    {avisos.length === 0 ? <section className="tarjeta p-6"><h2 className="font-semibold text-slate-900">No hay avisos por ahora</h2><p className="mt-1 text-sm text-slate-600">Cuando un lote o la bodega requiera atención, aparecerá aquí.</p></section> : <ul className="space-y-3">{avisos.map((aviso) => <li className={`tarjeta border p-4 ${color[aviso.prioridad]}`} key={aviso.id}><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold text-slate-900">{aviso.titulo}</p><p className="mt-1 text-sm text-slate-700">{aviso.detalle}</p>{aviso.lote && <p className="mt-1 text-xs text-slate-600">Lote {aviso.lote}</p>}</div><Link className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800" href={aviso.href}>Resolver</Link></div></li>)}</ul>}
  </main>;
}
