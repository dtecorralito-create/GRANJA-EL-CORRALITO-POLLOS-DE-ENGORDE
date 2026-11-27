"use server";

import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/auth";
import { edadOperacion } from "@/lib/operacion-diaria";
import { hoyGranja } from "@/lib/lotes";

export type EstadoDiario = { error?: string; exito?: string };

export async function guardarDiario(_estado: EstadoDiario, form: FormData): Promise<EstadoDiario> {
  const { supabase, perfil } = await exigirUsuario();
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

  const [{ data: lote }, { data: params }] = await Promise.all([
    supabase.from("v_lotes").select("fecha_ingreso,estado").eq("id_lote", idLote).maybeSingle(),
    supabase.from("parametros").select("nombre,valor").eq("nombre", "EDAD_INGRESO_DIAS").maybeSingle(),
  ]);
  if (!lote || lote.estado !== "Activo") return { error: "GRANJA: El lote no existe o está cerrado." };
  const { error } = await supabase.from("registro_diario").insert({
    id_registro: idRegistro,
    id_lote: idLote,
    fecha,
    edad_dias: edadOperacion(lote.fecha_ingreso, fecha, Number(params?.valor ?? 1)),
    consumo_alimento_lb: unidad === "g" ? cantidad / 453.59237 : cantidad,
    tipo_alimento: String(form.get("tipo_alimento") ?? "").trim() || null,
    agua,
    temp_min_c: tempMin,
    temp_max_c: tempMax,
    obs: obs || null,
    created_by: perfil.id,
  });
  if (error?.code === "23505") return { exito: "Ya estaba registrado." };
  if (error) return { error: error.message.includes("GRANJA:") ? error.message.slice(error.message.indexOf("GRANJA:")) : "No se pudo guardar el registro. Inténtalo de nuevo." };
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/control/diario`);
  revalidatePath("/diario");
  return { exito: "Registro guardado correctamente." };
}
