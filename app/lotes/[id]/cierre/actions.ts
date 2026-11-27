"use server";

import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/auth";

export async function cerrarLote(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const idLote = String(formData.get("id_lote") ?? "");
  const { error } = await supabase.rpc("cerrar_lote", {
    p_id_lote: idLote,
    p_fecha_cierre: String(formData.get("fecha_cierre") ?? ""),
    p_forzar: formData.get("forzar") === "on",
    p_id_operacion: String(formData.get("id_operacion") ?? ""),
  });
  if (error) throw new Error(error.message);
  revalidatePath(`/lotes/${idLote}/cierre`);
}

export async function reabrirLote(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const idLote = String(formData.get("id_lote") ?? "");
  const { error } = await supabase.rpc("reabrir_lote", {
    p_id_lote: idLote,
    p_motivo: String(formData.get("motivo") ?? ""),
    p_id_operacion: String(formData.get("id_operacion") ?? ""),
  });
  if (error) throw new Error(error.message);
  revalidatePath(`/lotes/${idLote}/cierre`);
}
