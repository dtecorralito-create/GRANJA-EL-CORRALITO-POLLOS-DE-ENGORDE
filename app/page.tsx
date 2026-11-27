import { exigirUsuario } from "@/lib/auth";

import { hoyGranja } from "@/lib/lotes";

import { TarjetaLote } from "@/components/TarjetaLote";

import { EstadoVacio, Pestanas, Tarjeta } from "@/components/ui";

import { BarraGeneral } from "@/components/ui";

import { EntradaTarjetas } from "@/components/ui/EntradaTarjetas";

import { salir } from "./cuenta-inactiva/actions";

import Link from "next/link";



export default async function Home({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {

  const { perfil, supabase } = await exigirUsuario();

  const cerrado = (await searchParams).ver === "cerrados";

  const [{ data }, { data: filasParametros }] = await Promise.all([

    supabase.from("v_lotes").select("*").eq("estado", cerrado ? "Cerrado" : "Activo").order("fecha_ingreso", { ascending: false }),

    supabase.from("parametros").select("nombre,valor").in("nombre", ["ETAPA_PREINICIAL_HASTA", "ETAPA_INICIAL_HASTA", "DIAS_FINALIZADOR", "DIAS_OBJETIVO_DEFAULT"]),

  ]);

  const valores = Object.fromEntries((filasParametros ?? []).map((fila) => [fila.nombre, Number(fila.valor)]));

  const parametros = { preinicialHasta: valores.ETAPA_PREINICIAL_HASTA, inicialHasta: valores.ETAPA_INICIAL_HASTA, diasFinalizador: valores.DIAS_FINALIZADOR, diasObjetivoDefault: valores.DIAS_OBJETIVO_DEFAULT };

  const { data: resumenes } = await supabase.from("v_lotes_resumen").select("id_lote,bajas,vendidas,aves_vivas");

  let balance: { ingresos: number; gastos: number } | null = null;

  if (perfil.rol === "admin") {
    const { data: lotesActivos } = await supabase.from("v_lotes").select("id_lote").eq("estado", "Activo");
    const idsActivos = (lotesActivos ?? []).map((lote) => lote.id_lote);
    if (idsActivos.length) {
      const [{ data: ventas }, { data: gastos }] = await Promise.all([
        supabase.from("v_ventas_admin").select("ingreso_usd").in("id_lote", idsActivos).eq("estado", "Autorizada"),
        supabase.from("gastos_lote").select("monto").in("id_lote", idsActivos),
      ]);
      balance = { ingresos: (ventas ?? []).reduce((sum, x) => sum + Number(x.ingreso_usd ?? 0), 0), gastos: (gastos ?? []).reduce((sum, x) => sum + Number(x.monto ?? 0), 0) };
    } else balance = { ingresos: 0, gastos: 0 };
  }

  return <><main className="panel">

    <header className="encabezado-pagina"><div><span className="estado-etiqueta">Pollos de engorde</span><h1>Buenos d&iacute;as, {perfil.nombre}</h1><p>Administra tus lotes y revisa su avance.</p></div><Link className="boton boton-primario" href="/lotes/nuevo">+ Nuevo lote</Link></header>

    {balance && <Tarjeta className="balance-general"><h2>Balance general - lotes activos</h2><div className="balance-cifras"><p>Ingresos <strong>${balance.ingresos.toFixed(2)}</strong></p><p>Gastos <strong>${balance.gastos.toFixed(2)}</strong></p><p>Balance <strong>${(balance.ingresos-balance.gastos).toFixed(2)}</strong></p></div></Tarjeta>}

    <section aria-labelledby="titulo-lotes"><div className="encabezado-pagina"><h2 id="titulo-lotes">Mis lotes</h2><Pestanas activa={cerrado ? "Cerrados" : "Activos"} /></div>

    {(data ?? []).length ? <EntradaTarjetas><div className="rejilla-tarjetas">{data!.map((lote) => { const conteos = resumenes?.find((r) => r.id_lote === lote.id_lote); return <TarjetaLote key={lote.id_lote} lote={lote} hoy={hoyGranja()} parametros={parametros} conteos={{ bajas: Number(conteos?.bajas ?? 0), vendidas: Number(conteos?.vendidas ?? 0) }} />; })}</div></EntradaTarjetas> : <div className="tarjeta"><EstadoVacio titulo={`A&uacute;n no hay lotes ${cerrado ? "cerrados" : "activos"}`} detalle={cerrado ? "Los lotes finalizados aparecer&aacute;n aqu&iacute;." : "Crea tu primer lote para comenzar a llevar el control."} /></div>}

    </section>

    {perfil.rol === "admin" && <p className="acciones"><Link className="boton boton-secundario" href="/usuarios">Administrar usuarios</Link></p>}

    <form action={salir} className="salir-form"><button className="boton boton-secundario">Cerrar sesi�n</button></form>

  </main><BarraGeneral actual="Inicio" /></>;

}

