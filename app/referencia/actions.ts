"use server";

import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/auth";
import { curvaSemilla, type FilaCurvaDalim } from "@/lib/dalim-calculos";

export async function guardarCurva(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const genetica = String(formData.get("genetica") ?? "");
  let filas: FilaCurvaDalim[];
  try {
    filas = JSON.parse(String(formData.get("filas") ?? "[]")) as FilaCurvaDalim[];
  } catch {
    throw new Error("No se pudieron leer las filas de la curva.");
  }
  const edades = filas.map((fila) => Number(fila.edad_dias));
  if (!genetica || !Array.isArray(filas) || filas.length === 0 || filas.some((fila) => fila.genetica !== genetica || !Number.isInteger(Number(fila.edad_dias)) || Number(fila.edad_dias) < 0 || [fila.peso_lb, fila.consumo_dia_lb, fila.consumo_acum_lb].some((valor) => valor != null && (!Number.isFinite(Number(valor)) || Number(valor) < 0))) || new Set(edades).size !== edades.length) {
    throw new Error("Revisa las edades y valores de la curva.");
  }
  const { error } = await supabase.from("tabla_referencia").upsert(filas.map((fila) => ({
    genetica,
    edad_dias: Number(fila.edad_dias),
    peso_lb: fila.peso_lb == null ? null : Number(fila.peso_lb),
    consumo_dia_lb: fila.consumo_dia_lb == null ? null : Number(fila.consumo_dia_lb),
    consumo_acum_lb: fila.consumo_acum_lb == null ? null : Number(fila.consumo_acum_lb),
  })), { onConflict: "genetica,edad_dias" });
  if (error) throw new Error("No se pudo guardar la curva. Comprueba que no haya edades duplicadas.");
  const { error: borrado } = await supabase.from("tabla_referencia").delete().eq("genetica", genetica).not("edad_dias", "in", `(${edades.join(",")})`);
  if (borrado) throw new Error("La curva se guardó, pero no se pudieron quitar las filas eliminadas.");
  revalidatePath("/referencia");
  revalidatePath("/lotes", "layout");
}

export async function restaurarCurva(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const genetica = String(formData.get("genetica") ?? "");
  if (!genetica) throw new Error("Selecciona una genética.");
  const filas = curvaSemilla(genetica);
  const { error } = await supabase.from("tabla_referencia").upsert(filas.map(({ genetica: gen, edad_dias, peso_lb, consumo_dia_lb, consumo_acum_lb }) => ({ genetica: gen, edad_dias, peso_lb, consumo_dia_lb, consumo_acum_lb })), { onConflict: "genetica,edad_dias" });
  if (error) throw new Error("No se pudo restaurar la curva.");
  const { error: borrado } = await supabase.from("tabla_referencia").delete().eq("genetica", genetica).gte("edad_dias", 50);
  if (borrado) throw new Error("La curva semilla se restauró, pero quedaron edades fuera de rango.");
  revalidatePath("/referencia");
}
