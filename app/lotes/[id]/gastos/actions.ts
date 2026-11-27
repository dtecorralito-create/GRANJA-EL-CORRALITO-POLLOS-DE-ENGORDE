"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";

const categorias = ["Mano de obra", "Energía eléctrica", "Agua", "Gas / Calefacción", "Cama / Viruta", "Transporte", "Mantenimiento", "Otros"];

export async function guardarGasto(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const idLote = String(formData.get("id_lote") ?? "");
  const categoria = String(formData.get("categoria") ?? "");
  const cantidad = Number(formData.get("cantidad"));
  const precio = Number(formData.get("precio_unitario"));
  const montoDirecto = Number(formData.get("monto"));
  const monto = cantidad > 0 && precio > 0 ? Math.round(cantidad * precio * 100) / 100 : montoDirecto;
  const fecha = String(formData.get("fecha") ?? "");
  const operacion = String(formData.get("id_operacion") ?? "");
  const descripcion = String(formData.get("descripcion") ?? "").trim() || categoria;
  if (!categorias.includes(categoria)) throw new Error("GRANJA: Elige una categoría de gasto válida.");
  if (!operacion || !Number.isFinite(monto) || monto <= 0) redirect(`/lotes/${encodeURIComponent(idLote)}/gastos?error=${encodeURIComponent("GRANJA: Escribe un total válido o cantidad y precio unitario.")}`);
  const detalle = [
    descripcion,
    cantidad > 0 ? `Cantidad: ${cantidad} ${String(formData.get("unidad") ?? "").trim()}` : "",
    precio > 0 ? `Precio unitario: $${precio.toFixed(2)}` : "",
    String(formData.get("proveedor") ?? "").trim() ? `Proveedor: ${String(formData.get("proveedor")).trim()}` : "",
    String(formData.get("obs") ?? "").trim() ? `Observación: ${String(formData.get("obs")).trim()}` : "",
  ].filter(Boolean).join(" · ");
  const { error } = await supabase.from("gastos_lote").insert({
    id_gasto: `G-${crypto.randomUUID()}`,
    id_lote: idLote,
    fecha,
    categoria,
    descripcion: detalle,
    monto,
    estado: String(formData.get("estado") ?? "Pagado") === "Pendiente" ? "Pendiente" : "Pagado",
    num_factura: String(formData.get("num_factura") ?? "").trim() || null,
    id_operacion: operacion,
  });
  const ruta = `/lotes/${encodeURIComponent(idLote)}/gastos`;
  if (error?.code === "23505") redirect(`${ruta}?mensaje=${encodeURIComponent("Ya estaba registrado")}`);
  if (error) redirect(`${ruta}?error=${encodeURIComponent(`GRANJA: ${error.message}`)}&id_operacion=${encodeURIComponent(String(formData.get("id_operacion") ?? ""))}`);
  revalidatePath(ruta);
}

export async function borrarGasto(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const idLote = String(formData.get("id_lote") ?? "");
  const { error } = await supabase.from("gastos_lote").delete().eq("id_gasto", String(formData.get("id_gasto") ?? "")).eq("id_lote", idLote);
  if (error) throw new Error(`GRANJA: ${error.message}`);
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/gastos`);
}
