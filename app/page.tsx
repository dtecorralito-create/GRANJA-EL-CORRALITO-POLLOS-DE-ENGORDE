import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { cargarDatosLotes, cargarParametrosLotes } from "@/lib/cargar-lotes";
import { hoyGranja } from "@/lib/lotes";
import { cambioSemanal, pendientesHoy, resumirLote, serieVentas, ventasPorTipo } from "@/lib/resumen-lote";
import { TarjetaLote } from "@/components/TarjetaLote";
import GraficaVentas from "@/components/inicio/GraficaVentas";
import { IndicadoresInicio } from "@/components/inicio/IndicadoresInicio";
import { PendienteHoy } from "@/components/inicio/PendienteHoy";
import { EstadoVacio, Pestanas } from "@/components/ui";

export default async function Home({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const { perfil, supabase } = await exigirUsuario();
  const admin = perfil.rol === "admin";
  const cerrado = (await searchParams).ver === "cerrados";
  const hoy = hoyGranja();
  const [{ data: activosData, error }, { data: cerradosData, error: errorCerrados }, parametros] = await Promise.all([
    supabase.from("v_lotes").select("*").eq("estado", "Activo").order("fecha_ingreso", { ascending: false }),
    cerrado ? supabase.from("v_lotes").select("*").eq("estado", "Cerrado").order("fecha_ingreso", { ascending: false }) : Promise.resolve({ data: [], error: null }),
    cargarParametrosLotes(supabase),
  ]);
  const activos = activosData ?? [];
  const mostrados = cerrado ? cerradosData ?? [] : activos;
  const ids = activos.map((l) => l.id_lote);
  const [{ datos, fallo }, diarios, porAutorizar, extrasPorAutorizar, porEntregar] = await Promise.all([
    cargarDatosLotes(supabase, [...new Set([...ids, ...mostrados.map((l) => l.id_lote)])], admin),
    supabase.from("registro_diario").select("id_lote").eq("fecha", hoy).not("consumo_alimento_lb", "is", null),
    admin ? supabase.from("v_ventas_admin").select("id_lote,ingreso_usd").eq("estado_venta", "Progreso") : null,
    admin ? supabase.from("ingresos_lote").select("id_lote,total").eq("estado", "Progreso") : null,
    supabase.from(admin ? "v_ventas_admin" : "v_ventas_op").select("id_venta").eq("entregado", false).neq("estado_venta", "Anulada"),
  ]);
  const falloDatos = Boolean(error || errorCerrados || fallo);
  const falloPendientes = falloDatos || [diarios, porAutorizar, extrasPorAutorizar, porEntregar].some((r) => r?.error);

  const resumenes = activos.map((l) => ({ lote: l, r: resumirLote(l, hoy, datos, parametros.etapa) }));
  const sumar = (valor: (r: (typeof resumenes)[number]["r"]) => number) => resumenes.reduce((s, x) => s + valor(x.r), 0);
  const deActivos = <T extends { id_lote: string }>(filas: T[] | undefined) => (filas ?? []).filter((f) => ids.includes(f.id_lote));
  const ventas = deActivos(datos.dinero?.ventas), extras = deActivos(datos.dinero?.extras);
  const serie = serieVentas(ventas, extras, hoy);
  const avesVivas = sumar((r) => r.avesVivas), bajas = sumar((r) => r.bajas), iniciales = sumar((r) => r.avesIniciales);
  const ingresos = sumar((r) => r.dinero?.ingresos ?? 0), gastos = sumar((r) => r.dinero?.invertido ?? 0);
  const pendientes = pendientesHoy({
    hoy,
    lotes: resumenes.map(({ lote, r }) => ({ id: lote.id_lote, galpon: lote.galpon, faltan: r.diasObjetivo - r.dia, ultimoPeso: r.ultimoPeso?.fecha ?? null })),
    diariosHoy: (diarios.data ?? []).map((d) => d.id_lote),
    porAutorizar: (porAutorizar?.data ?? []).map((v) => ({ id_lote: v.id_lote, monto: Number(v.ingreso_usd ?? 0) })),
    extrasPorAutorizar: (extrasPorAutorizar?.data ?? []).map((e) => ({ id_lote: e.id_lote, monto: Number(e.total ?? 0) })),
    porEntregar: porEntregar.data?.length ?? 0,
  });

  const hora = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/El_Salvador", hour: "numeric", hourCycle: "h23" }).format(new Date()));
  const saludo = hora < 12 ? "Buenos días" : hora < 19 ? "Buenas tardes" : "Buenas noches";
  const fechaHoy = new Intl.DateTimeFormat("es-SV", { timeZone: "America/El_Salvador", day: "numeric", month: "long", year: "numeric" }).format(new Date());

  return <main className="mx-auto w-full max-w-[1600px] space-y-6 px-4 py-5 text-gray-900 sm:px-6 lg:px-8">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{saludo}, {perfil.nombre}</h1><p className="mt-1 text-gray-600">{fechaHoy}</p></div>{admin && <Link className="boton boton-secundario" href="/lotes/nuevo">Nuevo lote</Link>}</header>
    {falloDatos ? <p role="alert" className="aviso aviso-error">No se pudieron cargar los datos de los lotes. Revisa tu conexión y vuelve a intentar.</p> : <>
      {(admin || activos.length > 0) && <IndicadoresInicio aves={{ vivas: avesVivas, bajas, iniciales, lotes: activos.length }} dinero={admin ? { ingresos, gastos, porCobrar: sumar((r) => r.dinero?.porCobrar ?? 0), cambio: cambioSemanal(serie) } : null} />}
      {activos.length > 0 && <PendienteHoy pendientes={pendientes} fallo={falloPendientes} />}
      <section aria-labelledby="titulo-lotes" className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><h2 id="titulo-lotes" className="text-xl font-bold">Mis lotes</h2><Pestanas activa={cerrado ? "Cerrados" : "Activos"} /></div>
        {mostrados.length ? <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">{mostrados.map((lote) => <TarjetaLote key={lote.id_lote} lote={lote} resumen={resumirLote(lote, hoy, datos, parametros.etapa)} parametros={parametros.etapa} limites={parametros.mortalidad} />)}</div>
          : <div className="tarjeta"><EstadoVacio titulo={`Aún no hay lotes ${cerrado ? "cerrados" : "activos"}`} detalle={cerrado ? "Los lotes finalizados aparecerán aquí." : "Crea tu primer lote para comenzar a llevar el control."} /></div>}
      </section>
      {admin && activos.length > 0 && <GraficaVentas serie={serie} tipos={ventasPorTipo(ventas, extras)} invertido={gastos} lotes={activos.map((l) => ({ id: l.id_lote, nombre: l.id_lote }))} />}
    </>}
  </main>;
}
