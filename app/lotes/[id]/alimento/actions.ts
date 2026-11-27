"use server";
import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/auth";
import { librasDesdeCantidad } from "@/lib/alimento";
import { redirect } from "next/navigation";

export async function registrarEntrega(formData: FormData) {
  const { perfil, supabase } = await exigirUsuario();
  const id_lote = String(formData.get("id_lote"));
  const cantidad = Number(formData.get("cantidad"));
  const unidad = String(formData.get("unidad")) === "bulto" ? "bulto" : "lb";
  const cantidad_lb = librasDesdeCantidad(cantidad, unidad);
  const tipo_alimento = String(formData.get("tipo_alimento"));
  let costo_lb: number | null = null;
  if (perfil.rol === "admin") {
    const { data: compras } = await supabase.from("v_compras_alimento_admin").select("cantidad_lb,costo_total").eq("tipo_alimento", tipo_alimento);
    const cantidadComprada = (compras ?? []).reduce((suma, compra) => suma + Number(compra.cantidad_lb), 0);
    const costoComprado = (compras ?? []).reduce((suma, compra) => suma + Number(compra.costo_total), 0);
    costo_lb = cantidadComprada > 0 ? costoComprado / cantidadComprada : null;
  }
  const { error } = await supabase.from("entregas_alimento").insert({
    id_entrega: crypto.randomUUID(), id_lote, fecha: String(formData.get("fecha")),
    tipo_alimento, cantidad_lb, costo_lb,
    obs: String(formData.get("obs") || "") || null, id_operacion: String(formData.get("id_operacion")),
  });
  if (error?.code === "23505") redirect(`/lotes/${encodeURIComponent(id_lote)}/alimento?mensaje=${encodeURIComponent("Ya estaba registrado")}`);
  if (error) redirect(`/lotes/${encodeURIComponent(id_lote)}/alimento?error=${encodeURIComponent(error.message)}&id_operacion=${encodeURIComponent(String(formData.get("id_operacion") ?? ""))}`);
  revalidatePath(`/lotes/${id_lote}/alimento`);
}
