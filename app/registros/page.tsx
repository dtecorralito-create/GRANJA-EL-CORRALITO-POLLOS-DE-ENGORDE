import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { normalizarRegistros } from "@/lib/registros";
import { ExportarRegistros } from "@/components/registros/exportar-registros";
import type { RegistroExportable } from "@/lib/registros-export-logica";

const tipos = ["Diario", "Baja", "Peso", "Preventa", "Venta", "Cobro", "Compra", "Entrega", "Gasto", "Sanidad"];
const slugs: Record<string, string> = { Diario: "diario", Baja: "baja", Peso: "peso", Preventa: "preventa", Venta: "venta", Cobro: "cobro", Compra: "compra", Entrega: "entrega", Gasto: "gasto", Sanidad: "sanidad" };

export default async function Registros({ searchParams }: { searchParams: Promise<{ lote?: string; tipo?: string; desde?: string; hasta?: string }> }) {
  const filtros = await searchParams;
  const { supabase, perfil } = await exigirUsuario();
  const admin = perfil.rol === "admin";
  // Las vistas de la migración 0008 aún no están declaradas en el tipo generado.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase as any;
  const [{ data: lotes }, { data: filas, error }] = await Promise.all([
    db.from("v_lotes").select("id_lote,galpon,fecha_ingreso,fecha_cierre").order("fecha_ingreso", { ascending: false }),
    db.from(admin ? "v_registros_lote_admin" : "v_registros_lote").select(admin ? "tipo,id,id_lote,fecha,autor,resumen,monto_usd" : "tipo,id,id_lote,fecha,autor,resumen").order("fecha", { ascending: false }).limit(500),
  ]);
  const registros = normalizarRegistros((filas ?? []) as unknown as Record<string, unknown>[]).filter((r) =>
    (!filtros.lote || r.id_lote === filtros.lote || (r.id_lote === null && r.tipo === "Compra")) &&
    (!filtros.tipo || r.tipo === filtros.tipo) &&
    (!filtros.desde || r.fecha.slice(0, 10) >= filtros.desde) &&
    (!filtros.hasta || r.fecha.slice(0, 10) <= filtros.hasta),
  );
  const listaLotes = (lotes ?? []) as { id_lote: string; galpon: string | null; fecha_ingreso: string; fecha_cierre: string | null }[];
  const nombres = new Map<string, string>(listaLotes.map((lote) => [lote.id_lote, lote.galpon || lote.id_lote]));
  const detalles = await Promise.all(registros.map(async (registro) => {
    const tablaPorTipo: Record<string, [string, string, string]> = {
      Diario: ["registro_diario", "id_registro", "id_registro,id_lote,fecha,consumo_alimento_lb,tipo_alimento,agua,temp_min_c,temp_max_c,obs"],
      Baja: ["bajas", "id_baja", "id_baja,id_lote,fecha,num_ave,motivo,peso_lb,obs"],
      Peso: ["control_peso", "id_control", "id_control,id_lote,fecha,aves_muestra,peso_total_lb,peso_prom_lb,obs"],
      Preventa: ["pesaje_individual", "id_registro", "id_registro,id_lote,fecha_pesaje,num_ave,peso_vivo_lb,es_outlier"],
      Venta: [admin ? "v_ventas_admin" : "v_ventas_op", "id_venta", admin ? "id_venta,id_lote,fecha,aves_vendidas,peso_pesado_lb,ingreso_usd,precio_usd_lb,cliente,forma_pago" : "id_venta,id_lote,fecha,aves_vendidas,cliente,forma_pago"],
      Cobro: ["pagos_venta", "id_pago", admin ? "id_pago,fecha,monto,forma_pago,id_venta" : "id_pago,fecha,forma_pago,id_venta"],
      Compra: ["v_compras_alimento_admin", "id_compra", admin ? "id_compra,fecha,tipo_alimento,cantidad_lb,costo_total,proveedor" : "id_compra,fecha,tipo_alimento,cantidad_lb,proveedor"],
      Entrega: [admin ? "entregas_alimento" : "v_entregas_alimento", "id_entrega", admin ? "id_entrega,id_lote,fecha,tipo_alimento,cantidad_lb,costo_lb" : "id_entrega,id_lote,fecha,tipo_alimento,cantidad_lb"],
      Gasto: ["gastos_lote", "id_gasto", "id_gasto,id_lote,fecha,categoria,descripcion,monto"],
      Sanidad: [admin ? "v_sanidad_admin" : "sanidad", "id", admin ? "id,id_lote,fecha,tipo,producto,monto_usd" : "id,id_lote,fecha,tipo,producto"],
    };
    const config = tablaPorTipo[registro.tipo];
    if (!config) return { registro, datos: {} as Record<string, unknown> };
    const { data } = await db.from(config[0]).select(config[2]).eq(config[1], registro.id).maybeSingle();
    return { registro, datos: (data ?? {}) as Record<string, unknown> };
  }));
  const exportables: RegistroExportable[] = detalles.map(({ registro, datos }) => {
    const lote = listaLotes.find((l) => l.id_lote === registro.id_lote);
    const campos: Record<string, string | number | null> = {};
    for (const [clave, valor] of Object.entries(datos)) if (valor === null || ["string", "number"].includes(typeof valor)) campos[clave] = valor as string | number | null;
    const num = (key: string) => Number(campos[key] ?? 0);
    if (registro.tipo === "Baja") campos.aves = num("num_ave");
    if (registro.tipo === "Peso") { campos.aves = num("aves_muestra"); campos.lb = num("peso_total_lb"); }
    if (registro.tipo === "Preventa") campos.lb = num("peso_vivo_lb");
    if (registro.tipo === "Venta") { campos.aves = num("aves_vendidas"); campos.lb = num("peso_pesado_lb"); if (admin) campos.usd = num("ingreso_usd"); }
    if (registro.tipo === "Cobro" || registro.tipo === "Gasto" || registro.tipo === "Sanidad") if (admin) campos.usd = num(registro.tipo === "Sanidad" ? "monto_usd" : "monto");
    if (registro.tipo === "Compra" || registro.tipo === "Entrega") { campos.lb = num("cantidad_lb"); if (admin) campos.usd = num("costo_total") || num("costo_lb") * num("cantidad_lb"); }
    return { tipo: registro.tipo, id: registro.id, lote: `${registro.id_lote ?? "Bodega"} · ${lote?.galpon ?? ""}${lote ? ` · ingreso ${lote.fecha_ingreso} · cierre ${lote.fecha_cierre ?? "activo"}` : ""}`, fecha: registro.fecha, autor: registro.autor ?? "Usuario del sistema", resumen: registro.resumen, datos: campos };
  });
  return <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 sm:px-6">
    <header><p className="text-sm text-muted-foreground">Historial de operaciones</p><h1 className="text-2xl font-semibold">Registros</h1></header>
    <form className="tarjeta grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
      <label className="grid gap-1 text-sm">Lote<select name="lote" defaultValue={filtros.lote ?? ""} className="h-11 rounded-md border bg-background px-3 text-base"><option value="">Todos los lotes</option>{listaLotes.map((l) => <option key={l.id_lote} value={l.id_lote}>{l.galpon || l.id_lote}</option>)}</select></label>
      <label className="grid gap-1 text-sm">Tipo<select name="tipo" defaultValue={filtros.tipo ?? ""} className="h-11 rounded-md border bg-background px-3 text-base"><option value="">Todos los tipos</option>{tipos.map((tipo) => <option key={tipo}>{tipo}</option>)}</select></label>
      <label className="grid gap-1 text-sm">Desde<input name="desde" type="date" defaultValue={filtros.desde} className="h-11 rounded-md border bg-background px-3 text-base" /></label>
      <label className="grid gap-1 text-sm">Hasta<input name="hasta" type="date" defaultValue={filtros.hasta} className="h-11 rounded-md border bg-background px-3 text-base" /></label>
      <button className="h-12 rounded-md bg-primary px-4 font-medium text-primary-foreground sm:col-span-2 lg:col-span-4">Filtrar registros</button>
    </form>
    <ExportarRegistros registros={exportables} admin={admin} filtro={`Lote: ${filtros.lote || "todos"}; tipo: ${filtros.tipo || "todos"}; desde: ${filtros.desde || "sin límite"}; hasta: ${filtros.hasta || "sin límite"}`} />
    {error ? <p role="alert" className="text-sm text-destructive">No se pudo cargar el historial. {error.message}</p> : null}
    {registros.length ? <>
      <div className="hidden overflow-hidden rounded-xl border bg-white/75 lg:block"><table className="w-full text-left text-sm"><thead className="border-b bg-muted/50"><tr>{["Fecha", "Tipo", "Lote", "Resumen", ...(admin ? ["Monto"] : [])].map((t) => <th className="px-4 py-3 font-medium" key={t}>{t}</th>)}</tr></thead><tbody>{registros.map((r) => <tr className="border-b last:border-0 hover:bg-muted/30" key={`${r.tipo}-${r.id}`}><td className="px-4 py-3 tabular-nums">{fecha(r.fecha)}</td><td className="px-4 py-3">{r.tipo}</td><td className="px-4 py-3">{r.id_lote ? nombres.get(r.id_lote) ?? r.id_lote : "Bodega"}</td><td className="px-4 py-3"><Link className="underline-offset-4 hover:underline" href={`/registros/${slugs[r.tipo] ?? ""}/${encodeURIComponent(r.id)}`}>{r.resumen}</Link></td>{admin ? <td className="px-4 py-3 tabular-nums">{dinero(r.monto_usd)}</td> : null}</tr>)}</tbody></table></div>
      <div className="grid gap-3 lg:hidden">{registros.map((r) => <Link key={`${r.tipo}-${r.id}`} href={`/registros/${slugs[r.tipo] ?? ""}/${encodeURIComponent(r.id)}`} className="tarjeta block p-4"><div className="flex justify-between gap-3"><strong>{r.tipo}</strong><time className="tabular-nums text-sm text-muted-foreground">{fecha(r.fecha)}</time></div><p className="mt-1 text-sm">{r.resumen}</p><p className="mt-2 text-xs text-muted-foreground">{r.id_lote ? nombres.get(r.id_lote) ?? r.id_lote : "Bodega"}{admin && r.monto_usd != null ? ` · ${dinero(r.monto_usd)}` : ""}</p></Link>)}</div>
    </> : <section className="tarjeta p-8 text-center"><h2 className="font-semibold">No hay registros con esos filtros</h2><p className="mt-1 text-sm text-muted-foreground">Prueba con otro lote, tipo o rango de fechas.</p></section>}
  </main>;
}

function fecha(value: string) { const [y, m, d] = value.slice(0, 10).split("-"); return `${d}/${m}/${y}`; }
function dinero(value: number | null | undefined) { return value == null ? "—" : `$${value.toFixed(2)}`; }
