import { exigirUsuario } from "@/lib/auth";
import { coincideBusqueda, normalizarRegistros } from "@/lib/registros";
import { ExportarRegistros } from "@/components/registros/exportar-registros";
import { ListaRegistros } from "@/components/registros/ListaRegistros";
import type { RegistroExportable } from "@/lib/registros-export-logica";

const tipos = ["Diario", "Baja", "Peso", "Preventa", "Venta", "Cobro", "Compra", "Entrega", "Gasto", "Sanidad"];
const LIMITE = 500;
const slugs: Record<string, string> = { Diario: "diario", Baja: "baja", Peso: "peso", Preventa: "preventa", Venta: "venta", Cobro: "cobro", Compra: "compra", Entrega: "entrega", Gasto: "gasto", Sanidad: "sanidad" };

export default async function Registros({ searchParams }: { searchParams: Promise<{ q?: string; lote?: string; tipo?: string; desde?: string; hasta?: string }> }) {
  const filtros = await searchParams;
  const { supabase, perfil } = await exigirUsuario();
  const admin = perfil.rol === "admin";
  // Las vistas de la migración 0008 aún no están declaradas en el tipo generado.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase as any;
  // Los filtros van en la consulta: así el límite se aplica a lo filtrado y no oculta registros antiguos.
  let consulta = db.from(admin ? "v_registros_lote_admin" : "v_registros_lote").select(admin ? "tipo,id,id_lote,fecha,autor,resumen,monto_usd" : "tipo,id,id_lote,fecha,autor,resumen");
  if (filtros.tipo) consulta = consulta.eq("tipo", filtros.tipo);
  if (filtros.desde) consulta = consulta.gte("fecha", filtros.desde);
  if (filtros.hasta) consulta = consulta.lte("fecha", `${filtros.hasta}T23:59:59.999`);
  if (filtros.lote && /^[\w-]+$/.test(filtros.lote)) consulta = consulta.or(`id_lote.eq.${filtros.lote},and(id_lote.is.null,tipo.eq.Compra)`);
  const [{ data: lotes }, { data: filas, error }] = await Promise.all([
    db.from("v_lotes").select("id_lote,galpon,fecha_ingreso,fecha_cierre").order("fecha_ingreso", { ascending: false }),
    consulta.order("fecha", { ascending: false }).limit(LIMITE),
  ]);
  const encontrados = normalizarRegistros((filas ?? []) as unknown as Record<string, unknown>[]).filter((r) =>
    (!filtros.lote || r.id_lote === filtros.lote || (r.id_lote === null && r.tipo === "Compra")) &&
    (!filtros.tipo || r.tipo === filtros.tipo) &&
    (!filtros.desde || r.fecha.slice(0, 10) >= filtros.desde) &&
    (!filtros.hasta || r.fecha.slice(0, 10) <= filtros.hasta),
  );
  const listaLotes = (lotes ?? []) as { id_lote: string; galpon: string | null; fecha_ingreso: string; fecha_cierre: string | null }[];
  const nombres = new Map<string, string>(listaLotes.map((lote) => [lote.id_lote, lote.galpon || lote.id_lote]));
  const todos = await Promise.all(encontrados.map(async (registro) => {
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
  const busqueda = (filtros.q ?? "").trim();
  const detalles = todos.filter(({ registro, datos }) => coincideBusqueda(busqueda, [registro.tipo, registro.resumen, registro.autor, registro.id_lote, nombres.get(registro.id_lote ?? "") ?? "", ...Object.values(datos)]));
  const registros = detalles.map(({ registro }) => registro);
  // Monto del alimento (solo admin): una Entrega vale libras × costo por libra; un Diario, lo que salió de bodega con él.
  const idsDiario = registros.filter((x) => x.tipo === "Diario").map((x) => `Entrega desde registro diario ${x.id}`);
  const { data: entregasDiario } = admin && idsDiario.length
    ? await db.from("entregas_alimento").select("obs,cantidad_lb,costo_lb").in("obs", idsDiario)
    : { data: [] };
  const costoDiario = new Map<string, number>();
  for (const e of (entregasDiario ?? []) as { obs: string; cantidad_lb: number; costo_lb: number | null }[]) {
    const id = e.obs.replace("Entrega desde registro diario ", "");
    costoDiario.set(id, (costoDiario.get(id) ?? 0) + Number(e.cantidad_lb) * Number(e.costo_lb ?? 0));
  }
  const montoMostrado = new Map<string, number>();
  for (const { registro, datos } of detalles) {
    if (registro.monto_usd != null) continue;
    if (registro.tipo === "Entrega" && datos.costo_lb != null) montoMostrado.set(`${registro.tipo}-${registro.id}`, Number(datos.cantidad_lb ?? 0) * Number(datos.costo_lb));
    if (registro.tipo === "Diario" && costoDiario.has(registro.id)) montoMostrado.set(`${registro.tipo}-${registro.id}`, costoDiario.get(registro.id)!);
  }
  const exportables: RegistroExportable[] = detalles.map(({ registro, datos }) => {
    const lote = listaLotes.find((l) => l.id_lote === registro.id_lote);
    const campos: Record<string, string | number | null> = {};
    for (const [clave, valor] of Object.entries(datos)) if (valor === null || ["string", "number"].includes(typeof valor)) campos[clave] = valor as string | number | null;
    const num = (key: string) => Number(campos[key] ?? 0);
    if (registro.tipo === "Baja") campos.aves = 1; // cada registro es un ave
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
      <label className="grid gap-1 text-sm sm:col-span-2 lg:col-span-4">Buscar<input name="q" type="search" defaultValue={busqueda} placeholder="Cliente, lote, producto, motivo…" className="h-12 rounded-md border bg-background px-3 text-base" /></label>
      <label className="grid gap-1 text-sm">Lote<select name="lote" defaultValue={filtros.lote ?? ""} className="h-11 rounded-md border bg-background px-3 text-base"><option value="">Todos los lotes</option>{listaLotes.map((l) => <option key={l.id_lote} value={l.id_lote}>{l.galpon || l.id_lote}</option>)}</select></label>
      <label className="grid gap-1 text-sm">Tipo<select name="tipo" defaultValue={filtros.tipo ?? ""} className="h-11 rounded-md border bg-background px-3 text-base"><option value="">Todos los tipos</option>{tipos.map((tipo) => <option key={tipo}>{tipo}</option>)}</select></label>
      <label className="grid gap-1 text-sm">Desde<input name="desde" type="date" defaultValue={filtros.desde} className="h-11 rounded-md border bg-background px-3 text-base" /></label>
      <label className="grid gap-1 text-sm">Hasta<input name="hasta" type="date" defaultValue={filtros.hasta} className="h-11 rounded-md border bg-background px-3 text-base" /></label>
      <button className="h-12 rounded-md bg-primary px-4 font-medium text-primary-foreground sm:col-span-2 lg:col-span-4">Filtrar registros</button>
    </form>
    <ExportarRegistros registros={exportables} admin={admin} filtro={`${busqueda ? `Buscar: ${busqueda}; ` : ""}Lote: ${filtros.lote || "todos"}; tipo: ${filtros.tipo || "todos"}; desde: ${filtros.desde || "sin límite"}; hasta: ${filtros.hasta || "sin límite"}`} />
    {error ? <p role="alert" className="text-sm text-destructive">No se pudo cargar el historial. {error.message}</p> : null}
    {encontrados.length >= LIMITE && <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Se revisaron los {LIMITE} registros más recientes de estos filtros. Para ver más antiguos, elige un lote o un rango de fechas.</p>}
    {registros.length ? <>
      <ListaRegistros admin={admin} filas={registros.map((r) => ({ clave: `${r.tipo}-${r.id}`, tipo: r.tipo, slug: slugs[r.tipo] ?? "", id: r.id, fecha: fecha(r.fecha), lote: r.id_lote ? nombres.get(r.id_lote) ?? r.id_lote : "Bodega", resumen: r.resumen, monto: !admin ? null : r.monto_usd != null ? dinero(r.monto_usd) : montoMostrado.has(`${r.tipo}-${r.id}`) ? dinero(montoMostrado.get(`${r.tipo}-${r.id}`)) : null, href: `/registros/${slugs[r.tipo] ?? ""}/${encodeURIComponent(r.id)}` }))} />
    </> : <section className="tarjeta p-8 text-center"><h2 className="font-semibold">No hay registros con esos filtros</h2><p className="mt-1 text-sm text-muted-foreground">Prueba con otra palabra, lote, tipo o rango de fechas.</p></section>}
  </main>;
}

function fecha(value: string) { const [y, m, d] = value.slice(0, 10).split("-"); return `${d}/${m}/${y}`; }
function dinero(value: number | null | undefined) { return value == null ? "—" : `$${value.toFixed(2)}`; }
