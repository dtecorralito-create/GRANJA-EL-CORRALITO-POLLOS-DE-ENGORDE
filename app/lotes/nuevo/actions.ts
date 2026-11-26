"use server";

import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { generarIdLote, validarNuevoLote } from "@/lib/lotes";

export async function crearLote(formData: FormData) {
  const { perfil, supabase, user } = await exigirUsuario();
  const validacion = validarNuevoLote(Object.fromEntries(formData));
  if (!validacion.ok) redirect(`/lotes/nuevo?error=datos`);
  const { data: existentes } = await supabase.from("lotes").select("id_lote");
  const id_lote = generarIdLote(
    validacion.datos.fecha_ingreso,
    validacion.datos.genetica,
    (existentes ?? []).map((l) => l.id_lote),
  );
  const { peso_inicial_lb, peso_inicial, unidad_peso, ...resto } =
    validacion.datos;
  const { error } = await supabase.from("lotes").insert({
    ...resto,
    id_lote,
    peso_inicial_lb,
    costo_pollito_total: perfil.rol === "admin" ? resto.costo_pollito_total : 0,
    created_by: user.id,
  });
  if (error?.code === "23505") redirect("/lotes/nuevo?error=colision");
  if (error) redirect("/lotes/nuevo?error=guardar");
  redirect(`/lotes/${encodeURIComponent(id_lote)}`);
}
