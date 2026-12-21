"use server";

import { createHash } from "node:crypto";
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
  const totalLb = unidad === "g" ? cantidad / 453.59237 : cantidad;
  // Dos alimentos el mismo día: "consumo" es el TOTAL del día y "consumo_mezcla" la parte del
  // segundo alimento. La parte del primero es la diferencia (nunca se suman de más).
  const mezcla = form.get("mezcla") === "on";
  const tipo2 = String(form.get("tipo_mezcla") ?? "").trim();
  const cantidad2 = mezcla ? Number(form.get("consumo_mezcla") ?? 0) : 0;
  if (mezcla && (!tipo || !tipo2 || tipo2 === tipo || !Number.isFinite(cantidad2) || cantidad2 <= 0 || cantidad2 >= totalLb)) {
    return { error: "Con dos alimentos: elige dos tipos distintos y escribe la parte del segundo alimento, que debe ser menor que el consumo total del día." };
  }
  const principalLb = mezcla ? totalLb - cantidad2 : totalLb;
  // Con dos alimentos, de bodega sale lo que se consumió de cada uno.
  const cantidadBodega = !entregar ? 0 : mezcla ? principalLb : Number(form.get("cantidad_bodega") ?? 0);
  if (!/^[0-9a-f-]{36}$/i.test(idOperacion) || (entregar && (!tipo || !Number.isFinite(cantidadBodega) || cantidadBodega <= 0))) return { error: "Revisa el tipo y la cantidad que entregarás de bodega." };
  const { data, error } = await supabase.rpc("registrar_diario", {
    p_id_registro: idRegistro,
    p_id_lote: idLote,
    p_fecha: fecha,
    p_consumo_alimento_lb: principalLb,
    p_tipo_alimento: tipo || null,
    p_cantidad_bodega_lb: cantidadBodega,
    p_agua: agua,
    p_temp_min_c: tempMin,
    p_temp_max_c: tempMax,
    p_obs: obs || null,
    p_id_operacion: idOperacion,
  });
  if (error) return { error: error.message.includes("GRANJA:") ? error.message.slice(error.message.indexOf("GRANJA:")) : "No se pudo guardar el registro. Inténtalo de nuevo." };

  // Segundo alimento del día: otro registro de la misma fecha (el análisis del día suma ambos
  // y el total coincide con el consumo escrito). Si se entrega de bodega, sale de su propio saldo.
  if (mezcla) {
    // Id del segundo alimento derivado del registro principal: nunca vacío y sin duplicar al reintentar.
    const h = createHash("sha256").update(`${idOperacion}:mezcla`).digest("hex");
    const idMezcla = `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
    const { error: errorMezcla } = await supabase.rpc("registrar_diario", {
      p_id_registro: idMezcla,
      p_id_lote: idLote,
      p_fecha: fecha,
      p_consumo_alimento_lb: cantidad2,
      p_tipo_alimento: tipo2,
      p_cantidad_bodega_lb: entregar ? cantidad2 : 0,
      p_agua: null,
      p_temp_min_c: null,
      p_temp_max_c: null,
      p_obs: `Junto con ${tipo || "otro alimento"}`,
      p_id_operacion: idMezcla,
    });
    if (errorMezcla) {
      const detalle = errorMezcla.message.includes("GRANJA:") ? errorMezcla.message.slice(errorMezcla.message.indexOf("GRANJA:")) : "Inténtalo de nuevo.";
      return { error: `Se guardó ${tipo || "el primer alimento"}, pero no ${tipo2}: ${detalle}` };
    }
  }
  if (data?.repetido) return { exito: "Ya estaba registrado." };
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/control/diario`);
  revalidatePath("/diario");
  return { exito: "Registro guardado correctamente." };
}
