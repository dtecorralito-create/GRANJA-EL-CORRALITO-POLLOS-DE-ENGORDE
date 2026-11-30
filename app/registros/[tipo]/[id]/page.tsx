import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { DetalleRegistro } from "@/components/registros/detalle-registro";

const configuracion: Record<string, { tipo: string; tabla: string; clave: string; columnas: string; vista?: string; dinero?: boolean }> = {
  diario: { tipo: "Diario", tabla: "registro_diario", clave: "id_registro", columnas: "id_registro,id_lote,fecha,edad_dias,consumo_alimento_lb,tipo_alimento,agua,temp_min_c,temp_max_c,obs,id_operacion,created_by,created_at" },
  baja: { tipo: "Baja", tabla: "bajas", clave: "id_baja", columnas: "id_baja,id_lote,fecha,edad_dias,motivo,peso_lb,num_ave,obs,created_by,created_at" },
  peso: { tipo: "Peso", tabla: "control_peso", clave: "id_control", columnas: "id_control,id_lote,fecha,edad_dias,aves_muestra,peso_total_lb,peso_prom_lb,peso_ref_lb,desviacion_pct,obs,created_by,created_at" },
  preventa: { tipo: "Preventa", tabla: "pesaje_individual", clave: "id_registro", columnas: "id_registro,id_lote,fecha_pesaje,num_ave,peso_vivo_lb,peso_vivo_g,es_outlier,lote_faena,created_by,created_at" },
  venta: { tipo: "Venta", tabla: "ventas", clave: "id_venta", columnas: "*", vista: "v_ventas_op" },
  cobro: { tipo: "Cobro", tabla: "pagos_venta", clave: "id_pago", columnas: "id_pago,id_venta,fecha,monto,forma_pago,created_by,created_at", dinero: true },
  compra: { tipo: "Compra", tabla: "compras_alimento", clave: "id_compra", columnas: "*", vista: "v_compras_alimento_admin", dinero: true },
  entrega: { tipo: "Entrega", tabla: "entregas_alimento", clave: "id_entrega", columnas: "id_entrega,id_lote,fecha,tipo_alimento,cantidad_lb,costo_lb,obs,created_by,created_at", dinero: true },
  gasto: { tipo: "Gasto", tabla: "gastos_lote", clave: "id_gasto", columnas: "id_gasto,id_lote,fecha,categoria,descripcion,cantidad,unidad,precio_unit,proveedor,obs,monto,estado,num_factura,created_by,created_at", dinero: true },
  sanidad: { tipo: "Sanidad", tabla: "sanidad", clave: "id", columnas: "id,id_lote,fecha,tipo,producto,dosis,unidad,via,duracion_dias,hora,dias_retiro,fecha_fin_retiro,num_factura,obs,created_by,created_at", dinero: true, vista: "v_sanidad_admin" },
};

export default async function PaginaDetalleRegistro({ params }: { params: Promise<{ tipo: string; id: string }> }) {
  const { tipo: slug, id } = await params;
  const config = configuracion[slug];
  if (!config) notFound();
  const { supabase, perfil } = await exigirUsuario();
  const admin = perfil.rol === "admin";
  // Las vistas de la migración 0008 aún no están declaradas en el tipo generado.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase as any;
  if ((slug === "compra" || slug === "cobro" || slug === "gasto") && !admin) notFound();
  const tabla = slug === "venta" ? (admin ? "v_ventas_admin" : "v_ventas_op") : slug === "entrega" ? (admin ? config.tabla : "v_entregas_alimento") : config.vista && admin ? config.vista : config.tabla;
  const columnas = slug === "venta" && admin ? "*" : config.columnas;
  const { data, error } = await db.from(tabla).select(columnas).eq(config.clave, id).maybeSingle();
  // Si el registro ya no existe (por ejemplo, se acaba de borrar), se avisa en vez de mostrar un 404.
  if (error || !data) return <main className="mx-auto w-full max-w-4xl space-y-4 px-4 py-8 sm:px-6"><section className="tarjeta p-6 text-center"><h1 className="text-xl font-semibold text-gray-900">Este registro ya no existe</h1><p className="mt-2 text-gray-700">Pudo haber sido borrado. Vuelve a la lista para ver los registros actuales.</p><Link href="/registros" className="boton boton-primario mt-4 inline-flex">Ir a Registros</Link></section></main>;
  const registro = data as unknown as Record<string, unknown>;
  const [{ data: lote }, { data: autorRegistro }] = await Promise.all([
    typeof registro.id_lote === "string" ? supabase.from("lotes").select("id_lote,galpon").eq("id_lote", registro.id_lote).maybeSingle() : Promise.resolve({ data: null }),
    db.from(config.tabla).select("created_by").eq(config.clave, id).maybeSingle(),
  ]);
  const autorId = typeof (autorRegistro as unknown as Record<string, unknown> | null)?.created_by === "string" ? String((autorRegistro as unknown as Record<string, unknown>).created_by) : "";
  const { data: perfilAutor } = autorId ? await supabase.from("perfiles").select("nombre").eq("id", autorId).maybeSingle() : { data: null };
  const { data: entregaDiaria } = slug === "diario" && typeof registro.id_operacion === "string"
    ? await db.from(admin ? "entregas_alimento" : "v_entregas_alimento").select("tipo_alimento,cantidad_lb").eq("id_operacion", registro.id_operacion).maybeSingle()
    : { data: null };
  const detalle = campos(config.tipo, registro, admin);
  if (entregaDiaria) detalle.push(["Entrega desde bodega", `${entregaDiaria.tipo_alimento}: ${Number(entregaDiaria.cantidad_lb).toLocaleString("es-SV")} lb`]);
  return <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-5 sm:px-6">
    <Link href="/registros" className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground">← Volver a registros</Link>
    <header><p className="text-sm text-muted-foreground">Detalle del registro</p><h1 className="text-2xl font-semibold">{config.tipo}</h1><p className="mt-1 text-sm text-muted-foreground">{typeof registro.id_lote === "string" ? lote?.galpon || lote?.id_lote || registro.id_lote : "Bodega"}</p></header>
    {error ? <p role="alert" className="text-destructive">No se pudo cargar el detalle: {error.message}</p> : null}
    <section className="tarjeta p-4 sm:p-6"><h2 className="mb-4 font-semibold">Datos capturados</h2><dl className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">{detalle.map(([label, valor]) => <div key={label} className="border-b py-3"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-base tabular-nums">{valor}</dd></div>)}</dl></section>
    <section className="tarjeta p-4 sm:p-6"><h2 className="font-semibold">Registro creado</h2><p className="mt-2 text-sm">Autor: {perfilAutor?.nombre ?? (autorId ? `Usuario ${autorId.slice(0, 8)}` : "Usuario del sistema")}</p><p className="mt-1 text-sm tabular-nums">Fecha y hora: {fechaHora(registro.created_at)}</p></section>
    {admin ? <DetalleRegistro tipo={slug} id={id} /> : null}
  </main>;
}

const etiquetas: Record<string, string> = {
  id_lote: "Lote", fecha: "Fecha", fecha_pesaje: "Fecha del pesaje", edad_dias: "Edad del lote (días)", consumo_alimento_lb: "Consumo de alimento (lb)", tipo_alimento: "Tipo de alimento", agua: "Agua (L)", temp_min_c: "Temperatura mínima (°C)", temp_max_c: "Temperatura máxima (°C)", obs: "Observación", motivo: "Motivo", peso_lb: "Peso (lb)", num_ave: "Número de ave", aves_muestra: "Aves en la muestra", peso_total_lb: "Peso total (lb)", peso_prom_lb: "Peso promedio por ave (lb)", peso_ref_lb: "Peso de referencia (lb)", desviacion_pct: "Desviación (%)", peso_vivo_lb: "Peso vivo (lb)", peso_vivo_g: "Peso vivo (g)", es_outlier: "Marcado como atípico", lote_faena: "Venta asociada", cliente: "Cliente", telefono: "Teléfono", lugar_entrega: "Lugar de entrega", aves_vendidas: "Aves vendidas", peso_pesado_lb: "Peso pesado (lb)", pesos_json: "Pesos por ave", precio_usd_lb: "Precio (USD/lb)", ingreso_usd: "Total de venta (USD)", forma_pago: "Forma de pago", estado_venta: "Estado", entregado: "Entregado", factura: "Factura", monto: "Monto (USD)", monto_usd: "Monto (USD)", id_venta: "Venta", categoria: "Categoría", descripcion: "Descripción", estado: "Estado del gasto", num_factura: "N.º de factura", cantidad: "Cantidad", unidad: "Unidad", lb_por_bulto: "Libras por bulto", cantidad_lb: "Cantidad (lb)", costo_total: "Costo total (USD)", costo_lb: "Costo por libra (USD/lb)", proveedor: "Proveedor", via: "Vía de aplicación", dosis: "Dosis", duracion_dias: "Duración (días)", hora: "Hora", dias_retiro: "Días de retiro", fecha_fin_retiro: "Fin del retiro sanitario", tipo: "Tipo", producto: "Producto", peso_vivo_ref_lb: "Peso vivo de referencia (lb)", peso_vivo_real: "Cuenta con peso vivo real", merma_lb: "Merma (lb)", merma_pct: "Merma (%)", rendimiento_pct: "Rendimiento (%)",
};
function campos(tipo: string, registro: Record<string, unknown>, admin: boolean): [string, string][] {
  const especificos: Record<string, string[]> = { Diario: ["fecha", "edad_dias", "consumo_alimento_lb", "tipo_alimento", "agua", "temp_min_c", "temp_max_c", "obs"], Baja: ["fecha", "edad_dias", "num_ave", "motivo", "peso_lb", "obs"], Peso: ["fecha", "edad_dias", "aves_muestra", "peso_total_lb", "peso_prom_lb", "peso_ref_lb", "desviacion_pct", "obs"], Preventa: ["fecha_pesaje", "num_ave", "peso_vivo_lb", "peso_vivo_g", "es_outlier", "lote_faena"], Venta: ["fecha", "cliente", "telefono", "lugar_entrega", "aves_vendidas", "peso_pesado_lb", "pesos_json", "forma_pago", "estado_venta", "entregado", "factura", "obs", ...(admin ? ["peso_vivo_ref_lb", "peso_vivo_real", "merma_lb", "merma_pct", "rendimiento_pct", "precio_usd_lb", "ingreso_usd"] : [])], Cobro: ["fecha", "monto", "forma_pago", "id_venta"], Compra: ["fecha", "tipo_alimento", "cantidad", "unidad", "lb_por_bulto", "cantidad_lb", "costo_total", "costo_lb", "proveedor", "obs"], Entrega: ["fecha", "tipo_alimento", "cantidad_lb", ...(admin ? ["costo_lb"] : []), "obs"], Gasto: ["fecha", "categoria", "descripcion", "cantidad", "unidad", "precio_unit", "proveedor", "monto", "estado", "num_factura", "obs"], Sanidad: ["fecha", "tipo", "producto", "dosis", "unidad", "via", "duracion_dias", "hora", "dias_retiro", "fecha_fin_retiro", ...(admin ? ["monto_usd"] : []), "num_factura", "obs"] };
  return (especificos[tipo] ?? []).filter((key) => registro[key] !== null && registro[key] !== undefined && registro[key] !== "").map((key) => [etiquetas[key] ?? key, mostrar(key, registro[key])]);
}
function mostrar(key: string, value: unknown) {
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (key === "fecha" || key === "fecha_pesaje" || key === "fecha_fin_retiro") return fecha(value);
  if (["monto", "monto_usd", "costo_total", "ingreso_usd"].includes(key)) return `$${Number(value).toFixed(2)}`;
  if (["precio_usd_lb", "costo_lb", "precio_unit"].includes(key)) return `$${Number(value).toFixed(4)}`;
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
function fecha(value: unknown) { const [y, m, d] = String(value).slice(0, 10).split("-"); return `${d}/${m}/${y}`; }
function fechaHora(value: unknown) { if (!value) return "No disponible"; return new Intl.DateTimeFormat("es-SV", { dateStyle: "short", timeStyle: "short", timeZone: "America/El_Salvador" }).format(new Date(String(value))); }
