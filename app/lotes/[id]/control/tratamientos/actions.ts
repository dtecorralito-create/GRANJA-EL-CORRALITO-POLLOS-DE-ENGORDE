"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";

const texto = (formData: FormData, campo: string) => String(formData.get(campo) ?? "").trim();
const volver = (id: string, clave: "error" | "mensaje", valor: string, operacion?: string): never => {
  const parametros = new URLSearchParams({ [clave]: valor });
  if (operacion) parametros.set("id_operacion", operacion);
  redirect(`/lotes/${encodeURIComponent(id)}/control/tratamientos?${parametros}`);
};

export async function guardarTratamiento(formData: FormData) {
  const { supabase, perfil } = await exigirUsuario();
  const idLote = texto(formData, "id_lote");
  const idOperacion = texto(formData, "id_operacion");
  const diasRetiro = Number(texto(formData, "dias_retiro") || 0);
  const duracion = Number(texto(formData, "duracion_dias") || 0);
  const monto = Number(texto(formData, "monto_usd") || 0);
  if (!idOperacion || !texto(formData, "producto") || !Number.isInteger(diasRetiro) || diasRetiro < 0 || !Number.isInteger(duracion) || duracion < 0 || monto < 0) {
    volver(idLote, "error", "GRANJA: Revisa el producto, duración y días de retiro.", idOperacion);
  }
  const { error } = await supabase.from("sanidad").insert({
    id: crypto.randomUUID(), id_lote: idLote, fecha: texto(formData, "fecha"),
    tipo: texto(formData, "tipo") || "Tratamiento", producto: texto(formData, "producto"),
    dosis: texto(formData, "dosis") || null, unidad: texto(formData, "unidad") || null,
    via: texto(formData, "via") || null, duracion_dias: duracion || null,
    hora: texto(formData, "hora") || null, dias_retiro: diasRetiro,
    monto_usd: perfil.rol === "admin" && texto(formData, "monto_usd") ? monto : null,
    num_factura: texto(formData, "num_factura") || null, obs: texto(formData, "obs") || null,
    id_operacion: idOperacion,
  });
  const ruta = `/lotes/${encodeURIComponent(idLote)}/control/tratamientos`;
  if (error?.code === "23505") volver(idLote, "mensaje", "Ya estaba registrado");
  if (error) volver(idLote, "error", error.message.startsWith("GRANJA:") ? error.message : `GRANJA: ${error.message}`, idOperacion);
  revalidatePath(ruta);
  volver(idLote, "mensaje", "Tratamiento registrado.");
}

export async function borrarTratamiento(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const idLote = texto(formData, "id_lote");
  const { error } = await supabase.from("sanidad").delete().eq("id", texto(formData, "id" )).eq("id_lote", idLote);
  if (error) throw new Error(`GRANJA: ${error.message}`);
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/control/tratamientos`);
}
