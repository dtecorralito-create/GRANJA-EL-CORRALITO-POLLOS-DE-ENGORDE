import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { DescargasReporte } from "@/components/reportes/DescargasReporte";
import { DescargarResumenCompleto } from "@/components/reportes/DescargarResumenCompleto";
import { seccionesResumenLote } from "@/lib/informe-lote";
import type { FilaReporte, Reporte } from "@/lib/db/tipos-reportes";

const fecha = (valor: string | null) => valor ? new Date(`${valor}T00:00:00`).toLocaleDateString("es-SV") : "—";
const numero = (valor: unknown) => Number(valor ?? 0);

export default async function PaginaReportes({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, perfil } = await exigirUsuario();
  const admin = perfil.rol === "admin";
  const [{ data: lote }, , { data: bajas }, { data: pesos }, { data: diario }, { data: entregas }] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,galpon,fecha_ingreso,fecha_cierre,estado,aves_iniciales,genetica").eq("id_lote", id).maybeSingle(),
    supabase.from("v_lotes_resumen").select("bajas,vendidas,aves_vivas").eq("id_lote", id).maybeSingle(),
    supabase.from("bajas").select("fecha,motivo,peso_lb").eq("id_lote", id).order("fecha"),
    supabase.from("control_peso").select("fecha,edad_dias,aves_muestra,peso_prom_lb,peso_ref_lb,desviacion_pct").eq("id_lote", id).order("fecha"),
    supabase.from("registro_diario").select("fecha,consumo_alimento_lb,agua,temp_min_c,temp_max_c,obs").eq("id_lote", id).order("fecha"),
    supabase.from("v_entregas_alimento").select("fecha,tipo_alimento,cantidad_lb,costo_lb").eq("id_lote", id).order("fecha"),
  ]);
  if (!lote) notFound();
  const reports: Reporte[] = [];
  const consultaSanidad = admin
    ? await supabase.from("v_sanidad_admin").select("fecha,tipo,producto,dosis,unidad,via,dias_retiro,monto_usd").eq("id_lote", id).order("fecha")
    : await supabase.from("sanidad").select("fecha,tipo,producto,dosis,unidad,via,dias_retiro").eq("id_lote", id).order("fecha");
  const sanidad = (consultaSanidad.data ?? []) as unknown as Record<string, string | number | null>[];
  const consultaVentas = admin
    ? await supabase.from("v_ventas_admin").select("fecha,cliente,tipo_producto,aves_vendidas,estado_venta,peso_pesado_lb,precio_usd_lb,ingreso_usd,saldo_usd").eq("id_lote", id).neq("estado_venta", "Anulada").order("fecha")
    : await supabase.from("v_ventas_op").select("fecha,cliente,tipo_producto,aves_vendidas,estado_venta").eq("id_lote", id).neq("estado_venta", "Anulada").order("fecha");
  const ventas = (consultaVentas.data ?? []) as unknown as { fecha: string; cliente: string | null; tipo_producto?: string; aves_vendidas: number; estado_venta: string; peso_pesado_lb?: number | null; precio_usd_lb?: number; ingreso_usd?: number; saldo_usd?: number }[];
  const add = (titulo: string, descripcion: string, filas: FilaReporte[], dinero = false) => {
    reports.push({ titulo, descripcion, columnas: filas[0] ? Object.keys(filas[0]) : ["Sin registros"], filas, dinero });
  };
  // Resumen completo (mismos cálculos que la ficha y el Resumen); se descarga como un solo PDF.
  const resumenCompleto = await seccionesResumenLote(supabase, id, admin);
  const ventaRows = (ventas ?? []).map((r) => admin ? { Fecha: fecha(r.fecha), Cliente: r.cliente, Tipo: r.tipo_producto ?? "Vivo", Aves: r.aves_vendidas, Libras: r.peso_pesado_lb, Precio: r.precio_usd_lb, Total: r.ingreso_usd, Deuda: r.saldo_usd, Estado: r.estado_venta } : { Fecha: fecha(r.fecha), Cliente: r.cliente, Tipo: r.tipo_producto ?? "Vivo", Aves: r.aves_vendidas, Estado: r.estado_venta });
  add(admin ? "Ventas con deuda por cliente" : "Ventas", "Ventas realizadas y su estado", ventaRows, admin);
  if (admin) {
    const deudas = new Map<string, number>();
    for (const r of ventas) deudas.set(r.cliente || "Sin cliente", (deudas.get(r.cliente || "Sin cliente") ?? 0) + numero(r.saldo_usd));
    add("Deuda por cliente", "Saldo pendiente agrupado por cliente", [...deudas].map(([Cliente, Deuda]) => ({ Cliente, Deuda: Deuda.toFixed(2) })), true);
    const [{ data: gastos }, { data: ingresos }] = await Promise.all([
      supabase.from("gastos_lote").select("fecha,categoria,descripcion,monto,proveedor").eq("id_lote", id).order("fecha"),
      supabase.from("ingresos_lote").select("fecha,tipo,descripcion,cliente,total,pagado").eq("id_lote", id).eq("estado", "Autorizado").order("fecha"),
    ]);
    add("Gastos", "Gastos registrados del lote", (gastos ?? []).map((r) => ({ Fecha: fecha(r.fecha), Categoría: r.categoria, Descripción: r.descripcion, Proveedor: r.proveedor, Total: numero(r.monto).toFixed(2) })), true);
    add("Ingresos extra", "Ingresos adicionales y estado de pago", (ingresos ?? []).map((r) => ({ Fecha: fecha(r.fecha), Tipo: r.tipo, Descripción: r.descripcion, Cliente: r.cliente, Total: numero(r.total).toFixed(2), Pagado: r.pagado ? "Sí" : "No" })), true);
  }
  add("Mortalidad", "Bajas registradas por fecha y motivo", (bajas ?? []).map((r) => ({ Fecha: fecha(r.fecha), Motivo: r.motivo, Aves: 1, "Peso lb": r.peso_lb })));
  add("Peso y conversión", "Controles de peso y consumo registrado en la semana", (pesos ?? []).map((r) => {
    const fechaControl = new Date(`${r.fecha}T12:00:00Z`);
    const inicio = new Date(fechaControl);
    inicio.setUTCDate(inicio.getUTCDate() - 6);
    const inicioISO = inicio.toISOString().slice(0, 10);
    const consumo = (diario ?? []).filter((d) => d.fecha >= inicioISO && d.fecha <= r.fecha).reduce((s, d) => s + numero(d.consumo_alimento_lb), 0);
    return { Fecha: fecha(r.fecha), Día: r.edad_dias, "Peso lb": r.peso_prom_lb, "Peso g": Math.round(numero(r.peso_prom_lb) * 453.59237), "Peso curva lb": r.peso_ref_lb, "Desviación %": r.desviacion_pct, "Consumo semanal lb": consumo };
  }));
  add("Alimento y bodega", "Entregas de alimento al lote", (entregas ?? []).map((r) => admin ? { Fecha: fecha(r.fecha), Tipo: r.tipo_alimento, Libras: r.cantidad_lb, "Costo por lb": r.costo_lb } : { Fecha: fecha(r.fecha), Tipo: r.tipo_alimento, Libras: r.cantidad_lb }));
  add("Consumo diario", "Consumo registrado, agua y temperaturas", (diario ?? []).map((r) => ({ Fecha: fecha(r.fecha), "Consumo lb": r.consumo_alimento_lb, "Agua L": r.agua, "Temperatura mín. °C": r.temp_min_c, "Temperatura máx. °C": r.temp_max_c, Observación: r.obs })));
  add("Tratamientos", "Historial sanitario y días de retiro", sanidad.map((r) => admin ? { Fecha: fecha(String(r.fecha)), Tipo: r.tipo, Producto: r.producto, Dosis: r.dosis, Unidad: r.unidad, Vía: r.via, "Retiro días": r.dias_retiro, Monto: r.monto_usd } : { Fecha: fecha(String(r.fecha)), Tipo: r.tipo, Producto: r.producto, Dosis: r.dosis, Unidad: r.unidad, Vía: r.via, "Retiro días": r.dias_retiro }));
  return <main className="space-y-5 p-4 sm:p-6"><header><h1 className="text-xl font-semibold text-slate-950">Reportes del lote</h1><p className="text-sm text-slate-600">Vista previa y descarga en PDF o CSV compatible con Excel.</p></header>
    <section className="tarjeta space-y-4 p-4"><div><h2 className="text-lg font-semibold text-gray-900">Resumen completo del lote</h2><p className="text-sm text-gray-700">Datos, producción, mortalidad, alimento{admin ? ", inversión, finanzas" : ""}, ventas y score en un solo PDF.</p></div>
      <DescargarResumenCompleto secciones={resumenCompleto} lote={id} galpon={lote.galpon ?? undefined} fechas={`${lote.fecha_ingreso} a ${lote.fecha_cierre ?? "activo"}`} />
      {resumenCompleto.map((s) => <details key={s.titulo} className="rounded-xl border border-gray-200 bg-card p-3"><summary className="cursor-pointer font-semibold text-gray-900">{s.titulo} <span className="font-normal text-gray-600">· {s.descripcion}</span></summary><div className="mt-2 max-w-full overflow-x-auto"><table className="tabla-movil w-full min-w-max text-left text-sm"><thead><tr>{s.columnas.map((c) => <th className="border-b p-2 font-medium" key={c}>{c}</th>)}</tr></thead><tbody>{s.filas.length ? s.filas.map((f, i) => <tr key={i}>{s.columnas.map((c) => <td className="border-b p-2 tabular-nums" data-l={c} key={c}>{String(f[c] ?? "—")}</td>)}</tr>) : <tr><td className="p-2 text-gray-600" colSpan={s.columnas.length}>Aún no hay datos.</td></tr>}</tbody></table></div></details>)}
    </section>
    {reports.map((reporte) => <section className="tarjeta space-y-3 p-4" key={reporte.titulo}><div><h2 className="font-semibold">{reporte.titulo}</h2><p className="text-sm text-slate-600">{reporte.descripcion}</p></div><div className="space-y-2 sm:hidden">{reporte.filas.length ? reporte.filas.map((fila, i) => <article className="rounded-lg border border-slate-200 p-3" key={i}><dl className="grid grid-cols-1 gap-2">{reporte.columnas.map((c) => <div className="flex min-w-0 justify-between gap-3 text-sm" key={c}><dt className="shrink-0 text-slate-500">{c}</dt><dd className="break-words text-right font-medium tabular-nums">{String(fila[c] ?? "—")}</dd></div>)}</dl></article>) : <p className="text-sm text-slate-500">Aún no hay registros.</p>}</div><div className="hidden max-w-full overflow-x-auto sm:block"><table className="w-full min-w-max text-left text-sm"><thead><tr>{reporte.columnas.map((c) => <th className="border-b p-2 font-medium" key={c}>{c}</th>)}</tr></thead><tbody>{reporte.filas.length ? reporte.filas.map((fila, i) => <tr key={i}>{reporte.columnas.map((c) => <td className="border-b p-2 tabular-nums" key={c}>{String(fila[c] ?? "—")}</td>)}</tr>) : <tr><td className="p-3 text-slate-500" colSpan={reporte.columnas.length}>Aún no hay registros.</td></tr>}</tbody></table></div><DescargasReporte reporte={reporte} lote={id} galpon={lote.galpon ?? undefined} fechas={`${lote.fecha_ingreso} a ${lote.fecha_cierre ?? "activo"}`} admin={admin}/></section>)}</main>;
}
