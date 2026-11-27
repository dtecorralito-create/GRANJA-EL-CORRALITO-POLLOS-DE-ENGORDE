"use server";

import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";

export type EstadoDiario = { error?: string; exito?: string };

export async function guardarDiario(_estado: EstadoDiario, form: FormData): Promise<EstadoDiario> {
  const { supabase } = await exigirUsuario();
  const idLote = String(form.get("id_lote") ?? "");
  const fecha = String(form.get("fecha") ?? "");
  const cantidad = Number(form.get("consumo") || 0);
  const unidad = String(form.get("unidad") || "lb");
  const aguaTexto = String(form.get("agua") ?? "");
  const tempMinTexto = String(form.get("temp_min") ?? "");
  const tempMaxTexto = String(form.get("temp_max") ?? "");
  const agua = aguaTexto === "" ? null : Number(aguaTexto);
  const tempMin = tempMinTexto === "" ? null : Number(tempMinTexto);
  const tempMax = tempMaxTexto === "" ? null : Number(tempMaxTexto);
  const obs = String(form.get("obs") ?? "").trim();
  const idRegistro = String(form.get("id_registro") ?? "");
  if (!idLote || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha > hoyGranja()) return { error: "La fecha no es válida o es futura." };
  if (!Number.isFinite(cantidad) || cantidad < 0 || (unidad !== "lb" && unidad !== "g") || (cantidad === 0 && !obs)) return { error: "Ingresa el consumo o una observación. El consumo no puede ser negativo." };
  if ([agua, tempMin, tempMax].some((n) => n !== null && (!Number.isFinite(n) || n < 0)) || [tempMin, tempMax].some((n) => n !== null && n > 50) || (tempMin !== null && tempMax !== null && tempMax < tempMin)) return { error: "Revisa agua y temperaturas. La temperatura debe estar entre 0 y 50 °C y la máxima no puede ser menor que la mínima." };
  if (!/^[0-9a-f-]{36}$/i.test(idRegistro)) return { error: "No se pudo identificar el formulario. Recarga la página e inténtalo de nuevo." };

  const { data: lote } = await supabase.from("v_lotes").select("estado").eq("id_lote", idLote).maybeSingle();
  if (!lote || lote.estado !== "Activo") return { error: "GRANJA: El lote no existe o está cerrado." };
  const idOperacion = String(form.get("id_operacion") ?? "");
  const entregar = form.get("entregar_bodega") === "on";
  const tipo = String(form.get("tipo_alimento") ?? "").trim();
  const cantidadBodega = entregar ? Number(form.get("cantidad_bodega") ?? 0) : 0;
  if (!/^[0-9a-f-]{36}$/i.test(idOperacion) || (entregar && (!tipo || !Number.isFinite(cantidadBodega) || cantidadBodega <= 0))) return { error: "Revisa el tipo y la cantidad que entregarás de bodega." };
  const { data, error } = await supabase.rpc("registrar_diario", {
    p_id_registro: idRegistro,
    p_id_lote: idLote,
    p_fecha: fecha,
    p_consumo_alimento_lb: unidad === "g" ? cantidad / 453.59237 : cantidad,
    p_tipo_alimento: tipo || null,
    p_cantidad_bodega_lb: cantidadBodega,
    p_agua: agua,
    p_temp_min_c: tempMin,
    p_temp_max_c: tempMax,
    p_obs: obs || null,
    p_id_operacion: idOperacion,
  });
  if (!error && data?.repetido) return { exito: "Ya estaba registrado." };
  if (error) return { error: error.message.includes("GRANJA:") ? error.message.slice(error.message.indexOf("GRANJA:")) : "No se pudo guardar el registro. Inténtalo de nuevo." };
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/control/diario`);
  revalidatePath("/diario");
  return { exito: "Registro guardado correctamente." };
}
