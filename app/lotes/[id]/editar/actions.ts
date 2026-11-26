"use server";

import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { puedeReducirAves, validarNuevoLote } from "@/lib/lotes";

export async function actualizarLote(id: string, formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const { data: actual } = await supabase
    .from("v_lotes")
    .select("*")
    .eq("id_lote", id)
    .maybeSingle();
  if (!actual) redirect("/");
  if (actual.estado === "Cerrado")
    redirect(`/lotes/${encodeURIComponent(id)}/editar?error=cerrado`);
  const validacion = validarNuevoLote(Object.fromEntries(formData));
  if (!validacion.ok)
    redirect(`/lotes/${encodeURIComponent(id)}/editar?error=datos`);
  if (!puedeReducirAves(validacion.datos.aves_iniciales, 0, 0))
    redirect(`/lotes/${encodeURIComponent(id)}/editar?error=aves`);
  const { peso_inicial_lb, peso_inicial, unidad_peso, ...datos } =
    validacion.datos;
  const { error } = await supabase
    .from("lotes")
    .update({ ...datos, peso_inicial_lb })
    .eq("id_lote", id);
  if (error) redirect(`/lotes/${encodeURIComponent(id)}/editar?error=guardar`);
  redirect(`/lotes/${encodeURIComponent(id)}`);
}
