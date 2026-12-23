import Link from "next/link";
import { EstadoVacio } from "@/components/ui";
import { CuadreLote } from "@/components/venta/CuadreLote";
import { FiltrosVentas } from "@/components/venta/FiltrosVentas";
import { ListaVentas } from "@/components/venta/lista-ventas";
import { SelectorLoteVenta, type OpcionLoteVenta } from "@/components/venta/selector-lote";
import { TotalesVentas } from "@/components/venta/TotalesVentas";
import { exigirUsuario } from "@/lib/auth";
import { cargarCuadres, cargarVentas, prepararLista } from "@/lib/cargar-ventas";
import { dineroDelLote } from "@/lib/cuadre";
import { edadLote, hoyGranja } from "@/lib/lotes";
import { etiquetaGalpon } from "@/lib/resumen-lote";
import { estadosVenta, filtrarVentas, TIPOS_VENTA, totalesVentas } from "@/lib/ventas-lista";

export const metadata = { title: "Ventas" };
const POR_PAGINA = 50;

export default async function VentasGlobales({ searchParams }: { searchParams: Promise<{ filtro?: string; tipo?: string; lote?: string; ver?: string }> }) {
  const { supabase, perfil } = await exigirUsuario();
  const admin = perfil.rol === "admin";
  const p = await searchParams;
  const hoy = hoyGranja();
  const [{ data: lotesData, error: errorLotes }, { data: resumen, error: errorResumen }, { ventas, fallo }] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,estado,galpon,fecha_ingreso,aves_iniciales").order("fecha_ingreso", { ascending: false }),
    supabase.from("v_lotes_resumen").select("id_lote,bajas,vendidas,aves_vivas"),
    cargarVentas(supabase, admin),
  ]);
  const lotes = lotesData ?? [], activos = lotes.filter((l) => l.estado === "Activo");
  const valor = {
    tipo: TIPOS_VENTA.find((t) => t === p.tipo) ?? "Todos",
    lote: lotes.some((l) => l.id_lote === p.lote) ? p.lote! : "Todos",
    filtro: estadosVenta(admin).includes(p.filtro ?? "") ? p.filtro! : "Todas",
  };
  const elegidas = filtrarVentas(ventas, { tipo: valor.tipo, lote: valor.lote, estado: valor.filtro });
  const ver = Math.min(1000, Math.max(POR_PAGINA, Number(p.ver) || POR_PAGINA));
  const [{ filas, fallo: falloPagos }, { cuadres, fallo: falloCuadres }] = await Promise.all([
    prepararLista(supabase, admin, elegidas.slice(0, ver)),
    cargarCuadres(supabase, activos.map((l) => l.id_lote)),
  ]);
  const error = Boolean(errorLotes || errorResumen || fallo);
  const de = (id: string) => resumen?.find((r) => r.id_lote === id);
  const nombre = (l: { id_lote: string; galpon: string | null }) => l.galpon ? `${etiquetaGalpon(l.galpon)}, ${l.id_lote}` : l.id_lote;
  const opcionesLote: OpcionLoteVenta[] = activos.map((l) => ({ id: l.id_lote, codigo: l.galpon || l.id_lote, dia: edadLote(l.fecha_ingreso, hoy), avesVivas: Number(de(l.id_lote)?.aves_vivas ?? 0) }));
  const masHref = `/ventas?${new URLSearchParams({ ...(valor.tipo !== "Todos" && { tipo: valor.tipo }), ...(valor.lote !== "Todos" && { lote: valor.lote }), ...(valor.filtro !== "Todas" && { filtro: valor.filtro }), ver: String(ver + POR_PAGINA) })}`;

  return <main className="mx-auto w-full max-w-[1600px] space-y-6 px-4 py-5 text-gray-900 sm:px-6 lg:px-8">
    <h1 className="m-0 text-2xl font-bold tracking-tight sm:text-3xl">Ventas</h1>
    {opcionesLote.length > 0 && <section className="tarjeta"><h2 className="mb-3 text-lg font-bold">Nueva venta</h2><SelectorLoteVenta lotes={opcionesLote} destino="global" /></section>}
    {error ? <p role="alert" className="aviso aviso-error">No se pudieron cargar las ventas. Revisa tu conexión y vuelve a intentar.</p> : <>
      {activos.length > 0 && <section aria-labelledby="titulo-cuadre" className="space-y-3"><h2 id="titulo-cuadre" className="m-0 text-xl font-bold">Cuadre por lote</h2>
        {falloCuadres ? <p role="alert" className="aviso aviso-error">No se pudieron cargar los cuadres.</p>
          : <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">{activos.map((l) => <CuadreLote key={l.id_lote} admin={admin} datos={{ id: l.id_lote, nombre: etiquetaGalpon(l.galpon), iniciales: Number(l.aves_iniciales), bajas: Number(de(l.id_lote)?.bajas ?? 0), vendidas: Number(de(l.id_lote)?.vendidas ?? 0), vivas: Number(de(l.id_lote)?.aves_vivas ?? 0), ventas: dineroDelLote(ventas, l.id_lote), cuadres: cuadres.filter((c) => c.id_lote === l.id_lote) }} />)}</div>}
      </section>}
      <section aria-labelledby="titulo-lista" className="space-y-4"><h2 id="titulo-lista" className="m-0 text-xl font-bold">Todas las ventas</h2>
        <FiltrosVentas valor={valor} lotes={lotes.map((l) => ({ id: l.id_lote, nombre: nombre(l) }))} estados={estadosVenta(admin)} />
        <TotalesVentas totales={totalesVentas(elegidas)} admin={admin} />
        {falloPagos && <p role="alert" className="aviso aviso-error">No se pudo cargar el detalle de los pagos. Los totales sí están completos.</p>}
        {filas.length ? <ListaVentas ventas={filas} loteId={filas[0].id_lote} admin={admin} puedeAutorizar={Boolean(perfil.es_super)} fecha={hoy} nombresLote={Object.fromEntries(lotes.map((l) => [l.id_lote, l.galpon ? etiquetaGalpon(l.galpon) : l.id_lote]))} />
          : <div className="tarjeta"><EstadoVacio titulo="Sin ventas" detalle={ventas.length ? "Ninguna venta cumple estos filtros." : "Las ventas registradas aparecerán aquí."} /></div>}
        {elegidas.length > filas.length && <div className="text-center"><p className="text-gray-600">Se muestran {filas.length} de {elegidas.length}.</p>{ver < 1000 ? <Link scroll={false} href={masHref} className="boton boton-secundario">Ver más ventas</Link> : <p className="text-gray-600">Usa los filtros para ver las demás.</p>}</div>}
      </section>
    </>}
  </main>;
}
