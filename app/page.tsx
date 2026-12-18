import Link from "next/link";
import { CalendarDays, Bird, ChartNoAxesColumnIncreasing, CircleDollarSign, CreditCard, ReceiptText, Wallet, Ellipsis, ArrowUpRight, ClipboardList, Scale, HeartPulse } from "lucide-react";
import { curvaDeGenetica } from "@/lib/curva-referencia";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { calcularIndicadoresGenerales, porcentajeMortalidad, resumirImportes } from "@/lib/inicio-dashboard";
import { TarjetaLoteConDatos } from "@/components/tarjeta-lote/TarjetaLoteConDatos";
import GraficasInicio from "@/components/inicio/GraficasInicio";
import { EstadoVacio, Pestanas } from "@/components/ui";
import { EntradaTarjetas } from "@/components/ui/EntradaTarjetas";

const dinero = (valor: number) => `$${valor.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const parametrosKpi = { VIAB_VERDE: 95, VIAB_ROJO: 90, MORT_VERDE: 3, MORT_ROJO: 5, ICA_VERDE: 1.8, ICA_ROJO: 2.2, GDP_VERDE: 0.12, GDP_ROJO: 0.1 };
const iconos = [Bird, HeartPulse, CircleDollarSign, ReceiptText, Wallet, CreditCard];

export default async function Home({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const { perfil, supabase } = await exigirUsuario();
  const cerrado = (await searchParams).ver === "cerrados";
  const [{ data: lotes }, { data: filasParametros }, { data: resumenes }] = await Promise.all([
    supabase.from("v_lotes").select("*").eq("estado", cerrado ? "Cerrado" : "Activo").order("fecha_ingreso", { ascending: false }),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["ETAPA_PREINICIAL_HASTA", "ETAPA_INICIAL_HASTA", "DIAS_FINALIZADOR", "DIAS_OBJETIVO_DEFAULT"]),
    supabase.from("v_lotes_resumen").select("id_lote,bajas,vendidas,aves_vivas"),
  ]);
  const parametrosValores = Object.fromEntries((filasParametros ?? []).map((fila) => [fila.nombre, Number(fila.valor)]));
  const parametrosEtapa = { preinicialHasta: parametrosValores.ETAPA_PREINICIAL_HASTA, inicialHasta: parametrosValores.ETAPA_INICIAL_HASTA, diasFinalizador: parametrosValores.DIAS_FINALIZADOR, diasObjetivoDefault: parametrosValores.DIAS_OBJETIVO_DEFAULT };
  const activosMostrados = (lotes ?? []).filter((lote) => lote.estado === "Activo");
  const [lotesActivosData, filasIndicadores] = perfil.rol === "admin"
    ? await Promise.all([supabase.from("v_lotes").select("*").eq("estado", "Activo"), supabase.from("parametros").select("nombre,valor").in("nombre", ["VIAB_VERDE", "VIAB_ROJO", "MORT_VERDE", "MORT_ROJO", "ICA_VERDE", "ICA_ROJO", "GDP_VERDE", "GDP_ROJO"])])
    : [null, null];
  const activos = lotesActivosData?.data ?? [];
  let resumenEconomico: { ingresos: number; gastos: number; porCobrar: number; porLote: { id_lote: string; ingresos: number; gastos: number }[] } | null = null;
  let ingresosSemanales: { etiqueta: string; ingresos: number }[] = [];
  let productivos: { id_lote: string; mortalidad: number; peso: number; curva: number }[] = [];
  let ventasRecientes: { id_venta: string; id_lote: string; fecha: string; cliente: string; ingreso_usd: number; estado_venta: string; saldo_usd: number }[] = [];
  let indicadores = calcularIndicadoresGenerales([], parametrosKpi);
  if (perfil.rol === "admin" && activos.length) {
    const ids = activos.map((lote) => lote.id_lote);
    const [{ data: ventas }, { data: gastos }, { data: sanidad }, { data: pesos }, { data: diarios }, { data: referencias }, { data: entregas }, { data: extras }] = await Promise.all([
      supabase.from("v_ventas_admin").select("id_venta,id_lote,fecha,cliente,ingreso_usd,saldo_usd,estado_venta,peso_pesado_lb,aves_vendidas").in("id_lote", ids).eq("estado_venta", "Autorizada"),
      supabase.from("gastos_lote").select("id_lote,monto").in("id_lote", ids),
      supabase.from("v_sanidad_admin").select("id_lote,monto_usd").in("id_lote", ids),
      supabase.from("control_peso").select("id_lote,edad_dias,peso_prom_lb,fecha").in("id_lote", ids).order("fecha"),
      supabase.from("registro_diario").select("id_lote,consumo_alimento_lb").in("id_lote", ids),
      supabase.from("tabla_referencia").select("genetica,edad_dias,peso_lb"),
      supabase.from("v_entregas_alimento").select("id_lote,cantidad_lb,costo_lb").in("id_lote", ids),
      supabase.from("ingresos_lote").select("id_lote,fecha,total,pagado").in("id_lote", ids).eq("estado", "Autorizado"),
    ]);
    const ventasRows = ventas ?? [];
    // Ingresos extra autorizados (menudencia, gallinaza, envío...) suman a los ingresos del Inicio.
    const extrasRows = (extras ?? []).map((fila) => ({ id_lote: fila.id_lote, fecha: fila.fecha, ingreso_usd: Number(fila.total ?? 0), pagado: Boolean(fila.pagado) }));
    const semanaPorClave = new Map<string, number>();
    for (const venta of [...ventasRows, ...extrasRows]) {
      const fecha = new Date(`${venta.fecha}T12:00:00Z`);
      const lunes = new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate()));
      lunes.setUTCDate(lunes.getUTCDate() - ((lunes.getUTCDay() + 6) % 7));
      const clave = lunes.toISOString().slice(0, 10);
      semanaPorClave.set(clave, (semanaPorClave.get(clave) ?? 0) + Number(venta.ingreso_usd ?? 0));
    }
    ingresosSemanales = [...semanaPorClave].sort(([a], [b]) => a.localeCompare(b)).slice(-8).map(([fecha, ingresos]) => ({ etiqueta: new Intl.DateTimeFormat("es-SV", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${fecha}T12:00:00Z`)), ingresos }));
    ventasRecientes = [...ventasRows].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 5).map((v) => ({ id_venta: v.id_venta, id_lote: v.id_lote, fecha: v.fecha, cliente: v.cliente || "Consumidor final", ingreso_usd: Number(v.ingreso_usd ?? 0), estado_venta: v.estado_venta, saldo_usd: Number(v.saldo_usd ?? 0) }));
    const gastosRows = [
      // Compra de pollitos de cada lote activo (costo total registrado al crear el lote).
      ...activos.map((lote) => ({ id_lote: lote.id_lote, monto: Number(lote.costo_pollito_total ?? 0) })),
      ...(gastos ?? []).map((fila) => ({ id_lote: fila.id_lote, monto: Number(fila.monto ?? 0) })),
      ...(sanidad ?? []).map((fila) => ({ id_lote: fila.id_lote, monto: Number(fila.monto_usd ?? 0) })),
      ...(entregas ?? []).map((fila) => ({ id_lote: fila.id_lote, monto: Number(fila.cantidad_lb ?? 0) * Number(fila.costo_lb ?? 0) })),
    ];
    const porLote = resumirImportes(ids, [...ventasRows, ...extrasRows].map((fila) => ({ id_lote: fila.id_lote, monto: Number(fila.ingreso_usd ?? 0) })), gastosRows);
    resumenEconomico = { ingresos: porLote.reduce((suma, fila) => suma + fila.ingresos, 0), gastos: porLote.reduce((suma, fila) => suma + fila.gastos, 0), porCobrar: ventasRows.reduce((suma, fila) => suma + Number(fila.saldo_usd ?? 0), 0) + extrasRows.filter((fila) => !fila.pagado).reduce((suma, fila) => suma + fila.ingreso_usd, 0), porLote };
    productivos = activos.map((lote) => {
      const pesoLote = (pesos ?? []).filter((fila) => fila.id_lote === lote.id_lote);
      const ultimo = pesoLote.at(-1);
      const edad = Number(ultimo?.edad_dias ?? 0);
      const curva = Number(curvaDeGenetica(referencias ?? [], lote.genetica).find((fila) => fila.edad_dias === edad)?.peso_lb ?? 0);
      const resumen = resumenes?.find((fila) => fila.id_lote === lote.id_lote);
      return { id_lote: lote.id_lote, mortalidad: porcentajeMortalidad(Number(resumen?.bajas ?? 0), Number(lote.aves_iniciales)), peso: Number(ultimo?.peso_prom_lb ?? lote.peso_inicial_lb ?? 0), curva };
    });
    const kpisPorLote = activos.map((lote) => {
      const id = lote.id_lote;
      const resumen = resumenes?.find((fila) => fila.id_lote === id);
      const ultimo = (pesos ?? []).filter((fila) => fila.id_lote === id).at(-1);
      const ref = curvaDeGenetica(referencias ?? [], lote.genetica).find((fila) => fila.edad_dias === Number(ultimo?.edad_dias ?? 0));
      return { avesIniciales: Number(lote.aves_iniciales), bajas: Number(resumen?.bajas ?? 0), vendidas: Number(resumen?.vendidas ?? 0), avesVivas: Number(resumen?.aves_vivas ?? lote.aves_iniciales), pesoInicial: Number(lote.peso_inicial_lb ?? 0), pesoActual: Number(ultimo?.peso_prom_lb ?? lote.peso_inicial_lb ?? 0), pesoEsperado: Number(ref?.peso_lb ?? 0), edad: Number(ultimo?.edad_dias ?? 1), alimentoLb: (diarios ?? []).filter((fila) => fila.id_lote === id).reduce((suma, fila) => suma + Number(fila.consumo_alimento_lb ?? 0), 0), lbVendidas: ventasRows.filter((fila) => fila.id_lote === id).reduce((suma, fila) => suma + Number(fila.peso_pesado_lb ?? 0), 0) };
    });
    const parametrosActuales = Object.fromEntries((filasIndicadores?.data ?? []).map((fila) => [fila.nombre, Number(fila.valor)]));
    indicadores = calcularIndicadoresGenerales(kpisPorLote, { ...parametrosKpi, ...parametrosActuales });
  }
  const resumenConteo = activosMostrados.reduce((suma, lote) => suma + Number(resumenes?.find((fila) => fila.id_lote === lote.id_lote)?.aves_vivas ?? lote.aves_iniciales), 0);
  const loteAccesoRapido = activosMostrados[0];
  const baseAcceso = loteAccesoRapido ? `/lotes/${encodeURIComponent(loteAccesoRapido.id_lote)}/control` : "/registros";
  const hora = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/El_Salvador", hour: "numeric", hourCycle: "h23" }).format(new Date()));
  const saludo = hora < 12 ? "Buenos días" : hora < 19 ? "Buenas tardes" : "Buenas noches";
  const fechaHoy = new Intl.DateTimeFormat("es-SV", { timeZone: "America/El_Salvador", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  const semanasConDatos = ingresosSemanales;
  const semanaActual = semanasConDatos.at(-1)?.ingresos;
  const semanaAnterior = semanasConDatos.at(-2)?.ingresos;
  const cambioIngresos = semanaActual !== undefined && semanaAnterior !== undefined && semanaAnterior > 0 ? ((semanaActual - semanaAnterior) / semanaAnterior) * 100 : null;
  const kpis = resumenEconomico ? [
    { titulo: "Aves vivas", valor: indicadores.avesVivas.toLocaleString("es-SV"), detalle: "En lotes activos", href: "/", icono: iconos[0] },
    { titulo: "Mortalidad", valor: `${indicadores.mortalidad.toFixed(2)}%`, detalle: `${indicadores.bajas} bajas · ${productivos.length} lotes con datos`, href: "/registros", icono: iconos[1] },
    { titulo: "Ingresos", valor: dinero(resumenEconomico.ingresos), detalle: "Lotes activos", href: "/ventas", icono: iconos[2] },
    { titulo: "Gastos", valor: dinero(resumenEconomico.gastos), detalle: "Lotes activos", href: "/gastos", icono: iconos[3] },
    { titulo: "Balance", valor: dinero(resumenEconomico.ingresos - resumenEconomico.gastos), detalle: "Ingresos menos gastos", href: "/reportes", icono: iconos[4] },
    { titulo: "Por cobrar", valor: dinero(resumenEconomico.porCobrar), detalle: "Saldo pendiente", href: "/ventas", icono: iconos[5] },
  ] : [];

  return <main className="mx-auto w-full max-w-[1600px] space-y-7 px-4 py-5 text-gray-900 sm:px-6 lg:px-8">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">{saludo}, {perfil.nombre}</h1><p className="mt-1 text-gray-600">Así va tu granja hoy</p></div><div className="flex flex-wrap items-center gap-3"><span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700"><CalendarDays size={17} className="text-emerald-700" />{fechaHoy}</span>{perfil.rol === "admin" && <Link className="inline-flex min-h-12 items-center justify-center rounded-full bg-emerald-600 px-5 font-semibold text-white transition hover:bg-emerald-700" href="/lotes/nuevo">+ Nuevo lote</Link>}</div></header>
    {perfil.rol === "operario" && <><nav aria-label="Accesos rápidos" className="grid grid-cols-4 gap-2 sm:max-w-xl">{[{ label: "Diario", href: "/diario", icon: ClipboardList }, { label: "Bajas", href: `${baseAcceso}/mortalidad`, icon: HeartPulse }, { label: "Pesar", href: `${baseAcceso}/pesos`, icon: Scale }, { label: "Preventa", href: `${baseAcceso}/preventa`, icon: ChartNoAxesColumnIncreasing }].map(({ label, href, icon: Icon }) => <Link key={label} href={href} className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white text-sm font-medium text-gray-700 transition hover:border-emerald-200 hover:bg-emerald-50"><span className="grid size-12 place-items-center rounded-full bg-emerald-50 text-emerald-700"><Icon size={21} /></span>{label}</Link>)}</nav><p className="text-sm text-gray-600">Aves vivas en tus lotes: <strong className="tabular-nums text-gray-900">{resumenConteo.toLocaleString("es-SV")}</strong></p></>}
    {perfil.rol === "admin" && <>
      <section aria-label="Indicadores generales" className="grid grid-cols-2 gap-3 xl:grid-cols-3 2xl:grid-cols-6">{kpis.map((kpi, indice) => { const Icon = kpi.icono; return <article key={kpi.titulo} className="relative min-w-0 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5"><div className="flex items-start justify-between gap-2"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Icon size={19} /></span><Link aria-label={`Ver ${kpi.titulo}`} href={kpi.href} className="grid size-9 place-items-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900"><Ellipsis size={20} /></Link></div><p className="mt-4 text-sm font-medium text-gray-600">{kpi.titulo}</p><p className="mt-1 truncate text-xl font-bold tabular-nums tracking-tight text-gray-900 sm:text-2xl">{kpi.valor}</p>{kpi.titulo === "Ingresos" && cambioIngresos !== null ? <p className={`mt-2 inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ${cambioIngresos >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{cambioIngresos >= 0 ? "↑" : "↓"} {Math.abs(cambioIngresos).toFixed(1)}% vs semana anterior</p> : <p className="mt-2 truncate text-xs text-gray-600">{indice === 0 && activos.length ? `${activos.length} lotes activos` : kpi.detalle}</p>}</article>; })}</section>
    </>}
    <section aria-labelledby="titulo-lotes" className="space-y-4"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><h2 id="titulo-lotes" className="text-xl font-bold">Mis lotes</h2><Pestanas activa={cerrado ? "Cerrados" : "Activos"} /></div>{(lotes ?? []).length ? <EntradaTarjetas><div className="rejilla-tarjetas">{lotes!.map((lote) => { const conteo = resumenes?.find((fila) => fila.id_lote === lote.id_lote); return <TarjetaLoteConDatos key={lote.id_lote} lote={lote} hoy={hoyGranja()} parametros={parametrosEtapa} conteos={{ bajas: Number(conteo?.bajas ?? 0), vendidas: Number(conteo?.vendidas ?? 0) }} />; })}</div></EntradaTarjetas> : <div className="rounded-2xl border border-gray-200 bg-white p-6"><EstadoVacio titulo={`Aún no hay lotes ${cerrado ? "cerrados" : "activos"}`} detalle={cerrado ? "Los lotes finalizados aparecerán aquí." : "Crea tu primer lote para comenzar a llevar el control."} /></div>}</section>
    {/* Gráficos y ventas recientes debajo de los lotes. */}
    {perfil.rol === "admin" && <>
      <GraficasInicio economicos={resumenEconomico?.porLote} semanales={ingresosSemanales} />
      <section aria-labelledby="ventas-recientes" className="overflow-hidden rounded-2xl border border-gray-200 bg-white"><div className="flex items-center justify-between border-b border-gray-100 px-5 py-4"><div><h2 id="ventas-recientes" className="font-semibold text-gray-900">Ventas recientes</h2><p className="text-sm text-gray-600">Últimas ventas autorizadas</p></div><Link href="/ventas" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">Ver ventas <ArrowUpRight size={15} className="inline" /></Link></div>{ventasRecientes.length ? <><div className="hidden overflow-x-auto sm:block"><table className="w-full text-left"><thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-600"><tr><th className="px-5 py-3">Cliente</th><th className="px-5 py-3">Fecha</th><th className="px-5 py-3">Total</th><th className="px-5 py-3">Estado</th><th className="px-5 py-3 text-right">Detalle</th></tr></thead><tbody>{ventasRecientes.map((venta) => <tr key={venta.id_venta} className="border-t border-gray-100"><td className="px-5 py-4 font-medium">{venta.cliente}</td><td className="px-5 py-4 text-gray-600">{new Date(`${venta.fecha}T12:00:00`).toLocaleDateString("es-SV")}</td><td className="px-5 py-4 font-semibold tabular-nums">{dinero(venta.ingreso_usd)}</td><td className="px-5 py-4"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${venta.saldo_usd <= 0 ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{venta.saldo_usd <= 0 ? "Pagado" : "Debe"}</span></td><td className="px-5 py-4 text-right"><Link aria-label="Abrir detalle de venta" href={`/lotes/${encodeURIComponent(venta.id_lote)}/ventas`} className="inline-grid size-9 place-items-center rounded-full hover:bg-gray-100"><Ellipsis size={19} /></Link></td></tr>)}</tbody></table></div><div className="grid gap-3 p-3 sm:hidden">{ventasRecientes.map((venta) => <Link key={venta.id_venta} href={`/lotes/${encodeURIComponent(venta.id_lote)}/ventas`} className="rounded-xl border border-gray-200 p-4"><div className="flex justify-between gap-3"><span className="font-semibold">{venta.cliente}</span><span className={`h-fit rounded-full px-2.5 py-1 text-xs font-semibold ${venta.saldo_usd <= 0 ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{venta.saldo_usd <= 0 ? "Pagado" : "Debe"}</span></div><div className="mt-2 flex justify-between text-sm text-gray-600"><span>{new Date(`${venta.fecha}T12:00:00`).toLocaleDateString("es-SV")}</span><strong className="tabular-nums text-gray-900">{dinero(venta.ingreso_usd)}</strong></div></Link>)}</div></> : <p className="px-5 py-8 text-center text-sm text-gray-600">Todavía no hay ventas autorizadas.</p>}</section>
    </>}
  </main>;
}
