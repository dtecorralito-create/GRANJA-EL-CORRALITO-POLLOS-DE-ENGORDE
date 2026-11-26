"use server";

import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/auth";
import { CATEGORIAS_GASTO } from "@/lib/ventas";
import { redirect } from "next/navigation";

export async function guardarGasto(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const idLote = String(formData.get("id_lote") ?? "");
  const categoria = String(formData.get("categoria") ?? "");
  const monto = Number(formData.get("monto"));
  if (!CATEGORIAS_GASTO.includes(categoria as (typeof CATEGORIAS_GASTO)[number])) throw new Error("Elige una categoría de gasto válida.");
  if (!Number.isFinite(monto) || monto <= 0) throw new Error("Escribe un monto mayor que cero.");
  const { error } = await supabase.from("gastos_lote").insert({
    id_gasto: `G-${crypto.randomUUID()}`,
    id_lote: idLote,
    fecha: String(formData.get("fecha") ?? ""),
    categoria,
    descripcion: String(formData.get("descripcion") ?? "").trim() || categoria,
    monto,
    estado: String(formData.get("estado") ?? "Pagado"),
    id_operacion: String(formData.get("id_operacion") ?? ""),
  });
  if (error?.code === "23505") redirect(`/lotes/${encodeURIComponent(idLote)}/gastos?mensaje=${encodeURIComponent("Ya estaba registrado")}`);
  if (error) redirect(`/lotes/${encodeURIComponent(idLote)}/gastos?error=${encodeURIComponent(error.message)}&id_operacion=${encodeURIComponent(String(formData.get("id_operacion") ?? ""))}`);
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/gastos`);
}
