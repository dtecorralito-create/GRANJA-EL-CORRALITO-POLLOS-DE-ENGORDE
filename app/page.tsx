import Link from "next/link";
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
    ? await Promise.all([
        supabase.from("v_lotes").select("*").eq("estado", "Activo"),
        supabase.from("parametros").select("nombre,valor").in("nombre", ["VIAB_VERDE", "VIAB_ROJO", "MORT_VERDE", "MORT_ROJO", "ICA_VERDE", "ICA_ROJO", "GDP_VERDE", "GDP_ROJO"]),
      ])
    : [null, null];
  const activos = lotesActivosData?.data ?? [];
  let resumenEconomico: { ingresos: number; gastos: number; porCobrar: number; porLote: { id_lote: string; ingresos: number; gastos: number }[] } | null = null;
  let productivos: { id_lote: string; mortalidad: number; peso: number; curva: number }[] = [];
  let indicadores = calcularIndicadoresGenerales([], parametrosKpi);
  if (perfil.rol === "admin" && activos.length) {
    const ids = activos.map((lote) => lote.id_lote);
    const [{ data: ventas }, { data: gastos }, { data: sanidad }, { data: pesos }, { data: diarios }, { data: referencias }, { data: entregas }] = await Promise.all([
      supabase.from("v_ventas_admin").select("id_lote,ingreso_usd,saldo_usd,peso_pesado_lb,aves_vendidas").in("id_lote", ids).eq("estado", "Autorizada"),
      supabase.from("gastos_lote").select("id_lote,monto").in("id_lote", ids),
      supabase.from("v_sanidad_admin").select("id_lote,monto_usd").in("id_lote", ids),
      supabase.from("control_peso").select("id_lote,edad_dias,peso_prom_lb,fecha").in("id_lote", ids).order("fecha"),
      supabase.from("registro_diario").select("id_lote,consumo_alimento_lb").in("id_lote", ids),
      supabase.from("tabla_referencia").select("genetica,edad_dias,peso_lb"),
      supabase.from("v_entregas_alimento").select("id_lote,cantidad_lb,costo_lb").in("id_lote", ids),
    ]);
    const ventasRows = ventas ?? [];
    const gastosRows = [
      ...(gastos ?? []).map((fila) => ({ id_lote: fila.id_lote, monto: Number(fila.monto ?? 0) })),
      ...(sanidad ?? []).map((fila) => ({ id_lote: fila.id_lote, monto: Number(fila.monto_usd ?? 0) })),
      ...(entregas ?? []).map((fila) => ({ id_lote: fila.id_lote, monto: Number(fila.cantidad_lb ?? 0) * Number(fila.costo_lb ?? 0) })),
    ];
    const porLote = resumirImportes(ids, ventasRows.map((fila) => ({ id_lote: fila.id_lote, monto: Number(fila.ingreso_usd ?? 0) })), gastosRows);
    resumenEconomico = {
      ingresos: porLote.reduce((suma, fila) => suma + fila.ingresos, 0),
      gastos: porLote.reduce((suma, fila) => suma + fila.gastos, 0),
      porCobrar: ventasRows.reduce((suma, fila) => suma + Number(fila.saldo_usd ?? 0), 0),
      porLote,
    };
    productivos = activos.map((lote) => {
      const pesoLote = (pesos ?? []).filter((fila) => fila.id_lote === lote.id_lote);
      const ultimo = pesoLote.at(-1);
      const edad = Number(ultimo?.edad_dias ?? 0);
      const curva = Number(curvaDeGenetica(referencias ?? [], lote.genetica).find((fila) => fila.edad_dias === edad)?.peso_lb ?? 0);
      const resumen = resumenes?.find((fila) => fila.id_lote === lote.id_lote);
      return {
        id_lote: lote.id_lote,
        mortalidad: porcentajeMortalidad(Number(resumen?.bajas ?? 0), Number(lote.aves_iniciales)),
        peso: Number(ultimo?.peso_prom_lb ?? lote.peso_inicial_lb ?? 0),
        curva,
      };
    });
    const kpisPorLote = activos.map((lote) => {
      const id = lote.id_lote;
      const resumen = resumenes?.find((fila) => fila.id_lote === id);
      const ultimo = (pesos ?? []).filter((fila) => fila.id_lote === id).at(-1);
      const ref = curvaDeGenetica(referencias ?? [], lote.genetica).find((fila) => fila.edad_dias === Number(ultimo?.edad_dias ?? 0));
      return {
        avesIniciales: Number(lote.aves_iniciales), bajas: Number(resumen?.bajas ?? 0), vendidas: Number(resumen?.vendidas ?? 0),
        avesVivas: Number(resumen?.aves_vivas ?? lote.aves_iniciales), pesoInicial: Number(lote.peso_inicial_lb ?? 0),
        pesoActual: Number(ultimo?.peso_prom_lb ?? lote.peso_inicial_lb ?? 0), pesoEsperado: Number(ref?.peso_lb ?? 0),
        edad: Number(ultimo?.edad_dias ?? 1), alimentoLb: (diarios ?? []).filter((fila) => fila.id_lote === id).reduce((suma, fila) => suma + Number(fila.consumo_alimento_lb ?? 0), 0),
        lbVendidas: ventasRows.filter((fila) => fila.id_lote === id).reduce((suma, fila) => suma + Number(fila.peso_pesado_lb ?? 0), 0),
      };
    });
    const parametrosActuales = Object.fromEntries((filasIndicadores?.data ?? []).map((fila) => [fila.nombre, Number(fila.valor)]));
    indicadores = calcularIndicadoresGenerales(kpisPorLote, { ...parametrosKpi, ...parametrosActuales });
  }
  const resumenConteo = activosMostrados.reduce((suma, lote) => suma + Number(resumenes?.find((fila) => fila.id_lote === lote.id_lote)?.aves_vivas ?? lote.aves_iniciales), 0);
  const loteAccesoRapido = activosMostrados[0];
  const baseAcceso = loteAccesoRapido ? `/lotes/${encodeURIComponent(loteAccesoRapido.id_lote)}/control` : "/registros";
  const desviacionPeso = indicadores.desviacionPeso;
  const pesoContraCurva = desviacionPeso === null ? "Sin referencia" : `${desviacionPeso > 0 ? "+" : ""}${desviacionPeso.toFixed(1)}% vs curva`;

  return <main className="panel space-y-6">
    <header className="encabezado-pagina"><div><span className="estado-etiqueta">Pollos de engorde</span><h1>Buenos días, {perfil.nombre}</h1><p>{perfil.rol === "admin" ? "Resumen general de tus lotes activos." : "Tus lotes y accesos rápidos para el trabajo de hoy."}</p></div></header>
    {perfil.rol === "operario" && <nav aria-label="Accesos rápidos" className="grid grid-cols-2 gap-3 sm:grid-cols-4"><Link className="boton boton-primario min-h-14" href="/diario">Registro diario</Link><Link className="boton boton-secundario min-h-14" href={`${baseAcceso}/mortalidad`}>Bajas</Link><Link className="boton boton-secundario min-h-14" href={`${baseAcceso}/pesos`}>Pesar</Link><Link className="boton boton-secundario min-h-14" href={`${baseAcceso}/preventa`}>Preventa</Link></nav>}
    {perfil.rol === "admin" && <>
      <section aria-label="Indicadores generales" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Aves vivas", indicadores.avesVivas.toLocaleString("es-EC"), "aves"],
          ["Mortalidad ponderada", `${indicadores.mortalidad.toFixed(2)}%`, `${indicadores.bajas} bajas / ${indicadores.iniciales} aves`],
          ["ICA", indicadores.ica ? indicadores.ica.toFixed(2) : "—", "lb alimento / lb producida"],
          ["Peso promedio", indicadores.pesoPromedio ? `${indicadores.pesoPromedio.toFixed(2)} lb` : "—", pesoContraCurva],
        ].map(([titulo, valor, detalle]) => <article className="tarjeta min-w-0" key={titulo}><p className="text-sm text-slate-600">{titulo}</p><p className="tabular-nums text-2xl font-semibold">{valor}</p><p className="text-xs text-slate-500">{detalle}</p></article>)}
        {resumenEconomico && [["Ingresos", resumenEconomico.ingresos], ["Gastos", resumenEconomico.gastos], ["Balance", resumenEconomico.ingresos - resumenEconomico.gastos], ["Por cobrar", resumenEconomico.porCobrar]].map(([titulo, monto]) => <article className="tarjeta min-w-0" key={String(titulo)}><p className="text-sm text-slate-600">{titulo}</p><p className="tabular-nums text-2xl font-semibold">{dinero(Number(monto))}</p><p className="text-xs text-slate-500">Lotes activos</p></article>)}
      </section>
      <GraficasInicio economicos={resumenEconomico?.porLote} productivos={productivos} />
      {!activos.length && <p className="tarjeta">Los indicadores aparecerán al activar lotes.</p>}
    </>}
    <section aria-labelledby="titulo-lotes"><div className="encabezado-pagina"><h2 id="titulo-lotes">Mis lotes</h2><Pestanas activa={cerrado ? "Cerrados" : "Activos"} />{perfil.rol === "admin" && <Link className="boton boton-primario" href="/lotes/nuevo">+ Nuevo lote</Link>}</div>
      {(lotes ?? []).length ? <EntradaTarjetas><div className="rejilla-tarjetas">{lotes!.map((lote) => { const conteo = resumenes?.find((fila) => fila.id_lote === lote.id_lote); return <TarjetaLoteConDatos key={lote.id_lote} lote={lote} hoy={hoyGranja()} parametros={parametrosEtapa} conteos={{ bajas: Number(conteo?.bajas ?? 0), vendidas: Number(conteo?.vendidas ?? 0) }} />; })}</div></EntradaTarjetas> : <div className="tarjeta"><EstadoVacio titulo={`Aún no hay lotes ${cerrado ? "cerrados" : "activos"}`} detalle={cerrado ? "Los lotes finalizados aparecerán aquí." : "Crea tu primer lote para comenzar a llevar el control."} /></div>}
      {perfil.rol === "operario" && activosMostrados.length > 0 && <p className="text-sm text-slate-600">Aves vivas en tus lotes: <strong className="tabular-nums">{resumenConteo.toLocaleString("es-EC")}</strong></p>}
    </section>
  </main>;
}
