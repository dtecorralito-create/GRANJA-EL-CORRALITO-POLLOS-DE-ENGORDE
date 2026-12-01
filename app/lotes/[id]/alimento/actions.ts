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

// Saca alimento de bodega por pérdida, devolución o venta (no se carga a ningún lote). Solo admin.
export async function registrarAjuste(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const id = texto(formData, "id_lote");
  const operacion = texto(formData, "id_operacion");
  const cantidad = Number(texto(formData, "cantidad"));
  const unidad = texto(formData, "unidad") === "bulto" ? "bulto" : "lb";
  const lbPorBulto = Number(texto(formData, "lb_por_bulto")) || 100;
  const monto = Number(texto(formData, "monto") || 0);
  if (!operacion || !Number.isFinite(cantidad) || cantidad <= 0 || !Number.isFinite(monto) || monto < 0) volver(id, "error", "GRANJA: Revisa la cantidad y el monto.", operacion);
  const { data, error } = await supabase.rpc("registrar_ajuste_alimento", {
    p_fecha: texto(formData, "fecha"),
    p_tipo_alimento: texto(formData, "tipo_alimento"),
    p_cantidad_lb: cantidad * (unidad === "bulto" ? lbPorBulto : 1),
    p_motivo: texto(formData, "motivo"),
    p_monto_recibido: monto,
    p_contraparte: texto(formData, "contraparte") || null,
    p_obs: texto(formData, "obs") || null,
    p_id_operacion: operacion,
    p_criterio: texto(formData, "criterio") || "aves_vivas",
  });
  if (error) volver(id, "error", error.message.includes("GRANJA:") ? error.message.slice(error.message.indexOf("GRANJA:")) : error.message, operacion);
  if (data?.repetido) volver(id, "mensaje", "Ya estaba registrado");
  revalidatePath(`/lotes/${id}/alimento`);
  volver(id, "mensaje", data?.valor_perdida ? `Alimento sacado de bodega. La pérdida de $${Number(data.valor_perdida).toFixed(2)} se repartió entre ${data.lotes} lote(s) activo(s).` : "Alimento sacado de bodega.");
}

export async function registrarEntrega(formData: FormData) {
  const { supabase } = await exigirUsuario();
  const id = texto(formData, "id_lote");
  const operacion = texto(formData, "id_operacion");
  const tipo = texto(formData, "tipo_alimento");
  const cantidad = Number(texto(formData, "cantidad"));
  const unidad = texto(formData, "unidad") === "bulto" ? "bulto" : "lb";
  if (!operacion || !Number.isFinite(cantidad) || cantidad <= 0) volver(id, "error", "GRANJA: Ingresa una cantidad válida.", operacion);
  const lbPorBulto = Number(texto(formData, "lb_por_bulto")) || 100;
  const cantidadLb = cantidad * (unidad === "bulto" ? lbPorBulto : 1);
  const { error } = await supabase.from("entregas_alimento").insert({ id_entrega: crypto.randomUUID(), id_lote: id,
    fecha: texto(formData, "fecha"), tipo_alimento: tipo, cantidad_lb: cantidadLb,
    id_operacion: operacion, obs: null });
  if (error?.code === "23505") volver(id, "mensaje", "Ya estaba registrado");
  if (error) volver(id, "error", error.message, operacion);
  revalidatePath(`/lotes/${id}/alimento`);
  revalidatePath(`/lotes/${id}/control/alimentacion`);
  volver(id, "mensaje", "Entrega registrada.");
}
