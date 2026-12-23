"use server";

import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/auth";
import { leerApariencia, type Apariencia } from "@/lib/tema";

export async function publicarApariencia(nueva: Apariencia | null) {
  const { supabase, perfil } = await exigirUsuario("admin");
  if (!(perfil as { es_super?: boolean }).es_super) return { ok: false, mensaje: "Solo el superadministrador puede cambiar los colores." };
  if (nueva && !leerApariencia(nueva)) return { ok: false, mensaje: "El color elegido no es válido." };
  const { error } = await supabase.rpc("guardar_apariencia", { p_fondo: nueva?.fondo ?? null, p_principal: nueva?.principal ?? null });
  if (error) {
    return { ok: false, mensaje: error.message.startsWith("GRANJA: ") ? error.message.slice(8) : "No se pudieron guardar los colores. Revisa tu conexión." };
  }
  revalidatePath("/", "layout");
  return { ok: true, mensaje: nueva ? "Colores publicados para todos." : "Todos vuelven a ver los colores originales." };
}
