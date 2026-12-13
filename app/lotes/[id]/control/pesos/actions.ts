"use server";

import { exigirUsuario } from "@/lib/auth";
import { edadOperacion, referencia } from "@/lib/operacion-diaria";
import { hoyGranja } from "@/lib/lotes";
import { analizarPesos } from "@/lib/analisis-pesos";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function guardarControlPeso(form: FormData) {
  const { supabase, perfil } = await exigirUsuario();
  const idLote = String(form.get("id_lote") ?? "");
  const idControl = String(form.get("id_control") ?? "");
  const fecha = String(form.get("fecha") ?? "");
  const ruta = `/lotes/${encodeURIComponent(idLote)}/control/pesos`;
  // Si viene una lista de pesos individuales, la muestra, el total, la uniformidad y el CV salen de ella.
  let lista: number[] = [];
  try { lista = JSON.parse(String(form.get("lista_pesos") ?? "[]")); } catch { lista = []; }
  lista = Array.isArray(lista) ? lista.map(Number).filter((n) => Number.isFinite(n) && n > 0 && n < 30) : [];
  const analisis = lista.length ? analizarPesos(lista) : null;
  const muestra = analisis ? analisis.n : Number(form.get("aves_muestra"));
  const cantidad = analisis ? lista.reduce((s, n) => s + n, 0) : Number(form.get("peso_total"));
  const unidad = analisis ? "lb" : form.get("unidad") === "g" ? "g" : "lb";
  const totalLb = unidad === "g" ? cantidad / 453.59237 : cantidad;
  const promedio = totalLb / muestra;
  const confirmado = form.get("confirmado") === "si";
  if (!idLote || !idControl || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha > hoyGranja()) {
    redirect(`${ruta}?error=${encodeURIComponent("La fecha o el lote no son válidos.")}&id_control=${encodeURIComponent(idControl)}`);
  }
  if (!Number.isInteger(muestra) || muestra < 1 || !Number.isFinite(promedio) || promedio <= 0 || promedio >= 30) {
    redirect(`${ruta}?error=${encodeURIComponent("La muestra debe tener aves y un peso promedio mayor que 0 y menor que 30 lb.")}&id_control=${encodeURIComponent(idControl)}`);
  }
  const [loteRes, curvaRes, paramsRes] = await Promise.all([
    supabase.from("v_lotes").select("fecha_ingreso,genetica,peso_inicial_lb,estado").eq("id_lote", idLote).single(),
    supabase.from("tabla_referencia").select("genetica,edad_dias,peso_lb,consumo_dia_lb,consumo_acum_lb").order("edad_dias"),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["EDAD_INGRESO_DIAS", "PESO_DESV_VERDE", "PESO_DESV_ROJO", "PESO_OBJETIVO_LB"]),
  ]);
  if (loteRes.error || !loteRes.data) redirect(`${ruta}?error=${encodeURIComponent("No se pudo cargar el lote.")}&id_control=${encodeURIComponent(idControl)}`);
  const parametros = Object.fromEntries((paramsRes.data ?? []).map((p) => [p.nombre, Number(p.valor)]));
  const edad = edadOperacion(loteRes.data.fecha_ingreso, fecha, parametros.EDAD_INGRESO_DIAS ?? 1);
  const pesoRef = referencia(curvaRes.data ?? [], loteRes.data.genetica, edad, "peso_lb") || null;
  const desviacion = pesoRef ? (promedio - pesoRef) / pesoRef * 100 : null;
  if (pesoRef && Math.abs(desviacion ?? 0) > 50 && !confirmado) {
    redirect(`${ruta}?error=${encodeURIComponent("El promedio se desvía más del 50% de la curva. Revisa la unidad, la muestra y confirma para continuar.")}&id_control=${encodeURIComponent(idControl)}`);
  }
  const { error } = await supabase.from("control_peso").insert({
    id_control: idControl,
    id_lote: idLote,
    fecha,
    edad_dias: edad,
    aves_muestra: muestra,
    peso_total_lb: totalLb,
    peso_prom_lb: promedio,
    peso_ref_lb: pesoRef,
    desviacion_pct: desviacion,
    uniformidad_pct: analisis && analisis.n >= 2 ? analisis.uniformidad : null,
    cv_pct: analisis && analisis.n >= 2 ? analisis.cv : null,
    obs: String(form.get("obs") ?? "").trim() || null,
    created_by: perfil.id,
  });
  if (error?.code === "23505") redirect(`${ruta}?guardado=repetido`);
  if (error) redirect(`${ruta}?error=${encodeURIComponent(error.message.startsWith("GRANJA:") ? error.message : "No se pudo guardar el control de peso.")}&id_control=${encodeURIComponent(idControl)}`);
  revalidatePath(ruta);
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/resumen`);
  redirect(`${ruta}?guardado=peso`);
}
