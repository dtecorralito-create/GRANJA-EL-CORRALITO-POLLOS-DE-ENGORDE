import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja, edadLote } from "@/lib/lotes";
import { GRAMOS_POR_LIBRA } from "@/lib/alimento";
import { Tarjeta } from "@/components/ui";
import { TarjetaRecomendacion } from "@/components/alimento/FormulariosAlimento";

const peso = (lb: number) => `${lb.toFixed(2)} lb (${(lb * GRAMOS_POR_LIBRA).toFixed(0)} g)`;
export default async function ControlAlimentacion({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await exigirUsuario();
  const [{ data: lote }, { data: resumen }, { data: parametros }] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,fecha_ingreso,fecha_cierre,estado,aves_iniciales,genetica,dias_objetivo").eq("id_lote", id).maybeSingle(),
    supabase.from("v_lotes_resumen").select("aves_vivas").eq("id_lote", id).maybeSingle(),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["DIAS_CRIANZA", "DIAS_OBJETIVO", "BULTO_LB"]),
  ]);
  if (!lote) notFound();
  const hoy = hoyGranja();
  const edad = edadLote(lote.fecha_ingreso, lote.estado === "Cerrado" && lote.fecha_cierre ? lote.fecha_cierre : hoy);
  const objetivo = Number(lote.dias_objetivo ?? parametros?.find((p) => p.nombre === "DIAS_OBJETIVO")?.valor ?? 42);
  const [{ data: referencia }, { data: diarios }] = await Promise.all([
    supabase.from("tabla_referencia").select("edad_dias,consumo_dia_lb").eq("genetica", lote.genetica).gte("edad_dias", 1).lte("edad_dias", objetivo).order("edad_dias"),
    supabase.from("registro_diario").select("fecha,edad_dias,consumo_alimento_lb").eq("id_lote", id).order("fecha"),
  ]);
  const porEdad = new Map((referencia ?? []).map((r) => [Number(r.edad_dias), Number(r.consumo_dia_lb ?? 0)]));
  const diaHoyLb = porEdad.get(edad) ?? 0;
  const aves = Number(resumen?.aves_vivas ?? lote.aves_iniciales);
  const gramosAve = diaHoyLb * GRAMOS_POR_LIBRA;
  const lbRestantes = [...porEdad].filter(([dia]) => dia >= edad).reduce((suma, [, lb]) => suma + lb * aves, 0);
  const porDia = new Map<number, number>();
  for (const fila of diarios ?? []) {
    const d = Number(fila.edad_dias);
    porDia.set(d, (porDia.get(d) ?? 0) + Number(fila.consumo_alimento_lb ?? 0));
  }
  const porEdadSorted = [...porEdad].sort(([a], [b]) => a - b);
  return <main className="contenido">
    <h1>Alimentación</h1>
    <p>Día {edad} de {objetivo} · {aves} aves vivas</p>
    <TarjetaRecomendacion gramosPorAve={gramosAve} aves={aves} bultoLb={Number(parametros?.find((p) => p.nombre === "BULTO_LB")?.valor ?? 100)} />
    <Tarjeta><h2>Alimento que falta hasta el sacrificio</h2><p><strong>{peso(lbRestantes)}</strong> · {(lbRestantes / Number(parametros?.find((p) => p.nombre === "BULTO_LB")?.valor ?? 100)).toFixed(2)} bultos</p></Tarjeta>
    <Tarjeta><h2>Consumo real vs. referencia</h2><div className="overflow-x-auto"><table><thead><tr><th>Día</th><th>Referencia (lb)</th><th>Registrado (lb)</th><th>Estado</th></tr></thead><tbody>{porEdadSorted.map(([dia, lb]) => {
      const registrado = porDia.get(dia);
      const esperado = lb * aves;
      return <tr key={dia} aria-current={dia === edad ? "date" : undefined} style={dia === edad ? { background: "#edf6ef", fontWeight: 700 } : undefined}>
        <td>{dia}{dia === edad ? " · Hoy" : ""}</td><td>{peso(esperado)}</td><td>{registrado === undefined ? "—" : peso(registrado)}</td><td>{registrado === undefined ? "Sin registro" : `${((registrado / Math.max(esperado, 0.001) - 1) * 100).toFixed(0)}%`}</td>
      </tr>;
    })}</tbody></table></div></Tarjeta>
  </main>;
}
