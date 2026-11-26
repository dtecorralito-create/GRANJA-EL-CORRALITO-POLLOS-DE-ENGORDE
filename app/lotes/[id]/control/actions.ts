"use server";

import { exigirUsuario } from "@/lib/auth";
import { edadOperacion, referencia } from "@/lib/operacion-diaria";
import { hoyGranja } from "@/lib/lotes";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function err(e: unknown) { return e instanceof Error ? e.message.replace(/^.*GRANJA:/, "GRANJA:") : "No se pudo guardar. Inténtalo de nuevo."; }

export async function guardarDiario(form: FormData) {
  const { supabase, perfil } = await exigirUsuario();
  const id = String(form.get("id_lote"));
  const [{ data: lote }, { data: params }] = await Promise.all([supabase.from("v_lotes").select("fecha_ingreso,estado").eq("id_lote", id).single(), supabase.from("parametros").select("nombre,valor").in("nombre", ["EDAD_INGRESO_DIAS"])]);
  const fecha = String(form.get("fecha"));
  if (fecha > hoyGranja()) redirect(`/lotes/${encodeURIComponent(id)}/control?error=${encodeURIComponent("La fecha no puede ser futura.")}`);
  const cantidad = Number(form.get("consumo") || 0);
  const unidad = form.get("unidad");
  const agua = Number(form.get("agua") || 0);
  const tempMin = form.get("temp_min") === "" ? null : Number(form.get("temp_min"));
  const tempMax = form.get("temp_max") === "" ? null : Number(form.get("temp_max"));
  if (cantidad < 0 || agua < 0 || [tempMin, tempMax].some((t) => t != null && (t < 0 || t > 50)) || (tempMin != null && tempMax != null && tempMax < tempMin)) redirect(`/lotes/${encodeURIComponent(id)}/control?error=${encodeURIComponent("Revisa consumo, agua y temperaturas: deben estar dentro de los rangos válidos.")}`);
  const { error } = await supabase.from("registro_diario").insert({ id_registro: crypto.randomUUID(), id_lote: id, fecha, edad_dias: edadOperacion(lote!.fecha_ingreso, fecha, Number(params?.find(p => p.nombre === "EDAD_INGRESO_DIAS")?.valor ?? 1)), consumo_alimento_lb: unidad === "g" ? cantidad / 453.59237 : cantidad, tipo_alimento: String(form.get("tipo_alimento") || "").trim() || null, agua: agua || null, temp_min_c: tempMin, temp_max_c: tempMax, obs: String(form.get("obs") || "").trim() || null, created_by: perfil.id });
  if (error) redirect(`/lotes/${encodeURIComponent(id)}/control?error=${encodeURIComponent(err(error))}`);
  revalidatePath(`/lotes/${id}/control`); redirect(`/lotes/${encodeURIComponent(id)}/control?guardado=diario`);
}

export async function guardarBajas(form: FormData) {
  const { supabase } = await exigirUsuario();
  const id = String(form.get("id_lote"));
  const idOperacion = String(form.get("id_operacion") ?? "");
  const cantidad = Number(form.get("cantidad"));
  if (!Number.isInteger(cantidad) || cantidad < 1 || String(form.get("fecha")) > hoyGranja()) redirect(`/lotes/${encodeURIComponent(id)}/control?error=${encodeURIComponent("Cantidad o fecha inválida.")}&id_operacion=${encodeURIComponent(idOperacion)}`);
  const valoresPeso = String(form.get("pesos") || "").split(",").map((x) => x.trim()).filter(Boolean);
  const pesos = valoresPeso.length ? valoresPeso.map((x) => Number(form.get("unidad") === "g" ? Number(x) / 453.59237 : x)) : null;
  if (pesos && (pesos.length !== cantidad || pesos.some((x) => !Number.isFinite(x) || x <= 0 || x >= 30))) {
    redirect(`/lotes/${encodeURIComponent(id)}/control?error=${encodeURIComponent("Indica un peso válido por cada ave o deja el campo vacío.")}&id_operacion=${encodeURIComponent(idOperacion)}`);
  }
  const { data, error } = await supabase.rpc("registrar_bajas", { p_id_lote: id, p_fecha: String(form.get("fecha")), p_cantidad: cantidad, p_motivo: String(form.get("motivo")), p_pesos: pesos, p_obs: String(form.get("obs") || "") || null, p_id_operacion: idOperacion });
  if (error) redirect(`/lotes/${encodeURIComponent(id)}/control?error=${encodeURIComponent(err(error))}&id_operacion=${encodeURIComponent(idOperacion)}`);
  revalidatePath(`/lotes/${id}/control`); redirect(`/lotes/${encodeURIComponent(id)}/control?guardado=${data?.repetido ? "repetido" : "bajas"}`);
}

export async function guardarPeso(form: FormData) {
  const { supabase, perfil } = await exigirUsuario();
  const id = String(form.get("id_lote"));
  const fecha = String(form.get("fecha"));
  if (fecha > hoyGranja()) redirect(`/lotes/${encodeURIComponent(id)}/control?error=${encodeURIComponent("La fecha no puede ser futura.")}`);
  const [loteRes, curvaRes, paramRes, anteriorRes, vivasRes] = await Promise.all([
    supabase.from("v_lotes").select("fecha_ingreso,genetica,peso_inicial_lb").eq("id_lote", id).single(),
    supabase.from("tabla_referencia").select("*").order("edad_dias"),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["EDAD_INGRESO_DIAS", "PESO_DESV_VERDE", "PESO_DESV_ROJO", "PESO_OBJETIVO_LB"]),
    supabase.from("control_peso").select("fecha,peso_prom_lb").eq("id_lote", id).lt("fecha", fecha).order("fecha", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("v_lotes_resumen").select("aves_vivas").eq("id_lote", id).single(),
  ]);
  const lote = loteRes.data!;
  const muestra = Number(form.get("aves_muestra"));
  const pesoTotal = Number(form.get("peso_total")) / (form.get("unidad") === "g" ? 453.59237 : 1);
  const promedio = pesoTotal / muestra;
  if (!Number.isInteger(muestra) || muestra <= 0 || !Number.isFinite(promedio) || promedio <= 0 || promedio >= 30) redirect(`/lotes/${encodeURIComponent(id)}/control?error=${encodeURIComponent("Muestra o peso inválido. El peso promedio debe ser mayor que 0 y menor que 30 lb.")}`);
  const edad = edadOperacion(lote.fecha_ingreso, fecha, 1);
  const pesoRef = referencia(curvaRes.data ?? [], lote.genetica, edad, "peso_lb") || null;
  const desviacionPct = pesoRef ? (promedio - pesoRef) / pesoRef * 100 : null;
  const params = Object.fromEntries((paramRes.data ?? []).map(p => [p.nombre, Number(p.valor)]));
  if (!form.get("confirmado") && pesoRef && Math.abs(desviacionPct!) > 50) redirect(`/lotes/${encodeURIComponent(id)}/control?confirmar=1&promedio=${promedio.toFixed(2)}`);
  const deltaDias = anteriorRes.data ? Math.max(0, Math.round((Date.parse(`${fecha}T00:00:00Z`) - Date.parse(`${anteriorRes.data.fecha}T00:00:00Z`)) / 86400000)) : Math.max(0, Math.round((Date.parse(`${fecha}T00:00:00Z`) - Date.parse(`${lote.fecha_ingreso}T00:00:00Z`)) / 86400000));
  const gdpLb = deltaDias ? (promedio - Number(anteriorRes.data?.peso_prom_lb ?? lote.peso_inicial_lb ?? 0)) / deltaDias : 0;
  const { error } = await supabase.from("control_peso").insert({ id_control: crypto.randomUUID(), id_lote: id, fecha, edad_dias: edad, aves_muestra: muestra, peso_total_lb: pesoTotal, peso_prom_lb: promedio, peso_ref_lb: pesoRef, desviacion_pct: desviacionPct, obs: String(form.get("obs") || "") || null, created_by: perfil.id });
  if (error) redirect(`/lotes/${encodeURIComponent(id)}/control?error=${encodeURIComponent(err(error))}`);
  revalidatePath(`/lotes/${id}/control`); redirect(`/lotes/${encodeURIComponent(id)}/control?guardado=peso`);
}

export async function borrarBaja(form: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const idLote = String(form.get("id_lote"));
  const idBaja = String(form.get("id_baja"));
  const { error } = await supabase.from("bajas").delete().eq("id_baja", idBaja);
  if (error) redirect(`/lotes/${encodeURIComponent(idLote)}/control?error=${encodeURIComponent(err(error))}`);
  revalidatePath(`/lotes/${idLote}/control`);
  redirect(`/lotes/${encodeURIComponent(idLote)}/control?guardado=baja_borrada`);
}
