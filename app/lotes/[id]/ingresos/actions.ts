"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";

const tipos = ["Menudencia", "Gallinaza", "Envío", "Otros"];

export async function guardarIngreso(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const idLote = String(formData.get("id_lote") ?? "");
  const ruta = `/lotes/${encodeURIComponent(idLote)}/ingresos`;
  const operacion = String(formData.get("id_operacion") ?? "");
  const tipo = String(formData.get("tipo") ?? "");
  const cantidad = Number(formData.get("cantidad") ?? 0);
  const precio = Number(formData.get("precio_unit") ?? 0);
  const montoManual = Number(formData.get("monto") ?? 0);
  const monto = Math.round((montoManual > 0 ? montoManual : cantidad * precio) * 100) / 100;
  if (!tipos.includes(tipo)) redirect(`${ruta}?error=${encodeURIComponent("GRANJA: Elige un tipo de ingreso válido.")}`);
  if (!operacion || !Number.isFinite(monto) || monto <= 0 || cantidad < 0 || precio < 0) redirect(`${ruta}?error=${encodeURIComponent("GRANJA: Ingresa un total o cantidad y precio válidos.")}`);
  const { error } = await supabase.rpc("registrar_ingreso_extra", {
    p_id_ingreso: `I-${crypto.randomUUID()}`, p_id_lote: idLote, p_fecha: String(formData.get("fecha") ?? ""),
    p_tipo: tipo, p_descripcion: String(formData.get("descripcion") ?? "").trim() || null,
    p_cliente: String(formData.get("cliente") ?? "").trim() || null, p_cantidad: cantidad || null,
    p_unidad: String(formData.get("unidad") ?? "").trim() || null, p_precio_unit: precio || null,
    p_total: monto, p_forma_pago: String(formData.get("forma_pago") ?? "Efectivo"),
    p_pagado: String(formData.get("pagado") ?? "true") === "true",
    p_num_factura: String(formData.get("num_factura") ?? "").trim() || null,
    p_obs: String(formData.get("obs") ?? "").trim() || null, p_id_operacion: operacion,
  });
  if (error?.code === "23505") redirect(`${ruta}?mensaje=${encodeURIComponent("Ya estaba registrado")}`);
  if (error) redirect(`${ruta}?error=${encodeURIComponent(`GRANJA: ${error.message}`)}&id_operacion=${encodeURIComponent(operacion)}`);
  revalidatePath(ruta);
}

// Autoriza uno o varios ingresos (solo superadministrador; la base lo valida).
export async function autorizarIngresos(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const idLote = String(formData.get("id_lote") ?? "");
  const ruta = `/lotes/${encodeURIComponent(idLote)}/ingresos`;
  const ids = formData.getAll("id_ingreso").map(String).filter(Boolean);
  const { data, error } = await supabase.rpc("autorizar_ingresos_extra" as never, { p_ids: ids } as never);
  if (error) redirect(`${ruta}?error=${encodeURIComponent(`GRANJA: ${error.message}`)}`);
  revalidatePath(ruta);
  revalidatePath("/");
  const n = Number((data as { autorizados?: number } | null)?.autorizados ?? 0);
  redirect(`${ruta}?mensaje=${encodeURIComponent(n === 1 ? "Ingreso autorizado" : `${n} ingresos autorizados`)}`);
}

export async function borrarIngreso(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const idLote = String(formData.get("id_lote") ?? "");
  const { error } = await supabase.rpc("borrar_ingreso_extra", { p_id_ingreso: String(formData.get("id_ingreso") ?? "") });
  if (error) throw new Error(`GRANJA: ${error.message}`);
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/ingresos`);
}
