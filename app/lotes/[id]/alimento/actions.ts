"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";

const texto = (formData: FormData, campo: string) => String(formData.get(campo) ?? "").trim();
const volver = (id: string, clave: "error" | "mensaje", valor: string, operacion?: string): never => {
  const params = new URLSearchParams({ [clave]: valor });
  if (operacion) params.set("id_operacion", operacion);
  redirect(`/lotes/${encodeURIComponent(id)}/alimento?${params}`);
};

export async function registrarCompra(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const id = texto(formData, "id_lote");
  const operacion = texto(formData, "id_operacion");
  const cantidad = Number(texto(formData, "cantidad"));
  const costo = Number(texto(formData, "costo_total"));
  const lbPorBulto = Number(texto(formData, "lb_por_bulto"));
  if (!operacion || !Number.isFinite(cantidad) || cantidad <= 0 || !Number.isFinite(costo) || costo <= 0 || !Number.isFinite(lbPorBulto) || lbPorBulto <= 0) volver(id, "error", "GRANJA: Revisa cantidad, libras por bulto y costo total.", operacion);
  const { error } = await supabase.from("compras_alimento").insert({
    id_compra: crypto.randomUUID(), fecha: texto(formData, "fecha"), tipo_alimento: texto(formData, "tipo_alimento"), cantidad,
    unidad: texto(formData, "unidad"), lb_por_bulto: lbPorBulto, costo_total: costo,
    proveedor: texto(formData, "proveedor") || null, id_operacion: operacion,
  });
  if (error?.code === "23505") volver(id, "mensaje", "Ya estaba registrado");
  if (error) volver(id, "error", error.message, operacion);
  revalidatePath(`/lotes/${id}/alimento`);
  volver(id, "mensaje", "Compra registrada en bodega.");
}

export async function registrarEntrega(formData: FormData) {
  const { supabase } = await exigirUsuario();
  const id = texto(formData, "id_lote");
  const operacion = texto(formData, "id_operacion");
  const tipo = texto(formData, "tipo_alimento");
  const cantidad = Number(texto(formData, "cantidad"));
  const unidad = texto(formData, "unidad") === "bulto" ? "bulto" : "lb";
  if (!operacion || !Number.isFinite(cantidad) || cantidad <= 0) volver(id, "error", "GRANJA: Ingresa una cantidad válida.", operacion);
  const { data: compras } = await supabase.from("v_compras_alimento_admin").select("cantidad_lb,costo_total").eq("tipo_alimento", tipo);
  const lbCompradas = (compras ?? []).reduce((s, fila) => s + Number(fila.cantidad_lb), 0);
  const costoComprado = (compras ?? []).reduce((s, fila) => s + Number(fila.costo_total), 0);
  const costoLb = lbCompradas > 0 ? costoComprado / lbCompradas : 0;
  const lbPorBulto = Number(texto(formData, "lb_por_bulto")) || 100;
  const cantidadLb = cantidad * (unidad === "bulto" ? lbPorBulto : 1);
  const { perfil } = await exigirUsuario();
  const { error } = await supabase.from("entregas_alimento").insert({ id_entrega: crypto.randomUUID(), id_lote: id,
    fecha: texto(formData, "fecha"), tipo_alimento: tipo, cantidad_lb: cantidadLb,
    costo_lb: perfil.rol === "admin" ? costoLb : null,
    id_operacion: operacion, obs: null });
  if (error?.code === "23505") volver(id, "mensaje", "Ya estaba registrado");
  if (error) volver(id, "error", error.message, operacion);
  revalidatePath(`/lotes/${id}/alimento`);
  revalidatePath(`/lotes/${id}/control/alimentacion`);
  volver(id, "mensaje", "Entrega registrada.");
}
