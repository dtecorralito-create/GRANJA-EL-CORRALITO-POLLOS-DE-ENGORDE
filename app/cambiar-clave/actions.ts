"use server";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { validarClaveNueva } from "@/lib/permisos";
import { crearClienteAdmin } from "@/lib/supabase/admin";
export async function cambiarClave(f: FormData) {
  const { user, supabase } = await exigirUsuario();
  const clave = String(f.get("clave") || "");
  if (clave !== String(f.get("repetir") || ""))
    redirect("/cambiar-clave?error=coinciden");
  if (validarClaveNueva(clave)) redirect("/cambiar-clave?error=clave");
  const { error } = await supabase.auth.updateUser({ password: clave });
  if (error) redirect("/cambiar-clave?error=clave");
  const admin = crearClienteAdmin();
  await admin.auth.admin.updateUserById(user.id, {
    app_metadata: { ...user.app_metadata, debe_cambiar_clave: false },
  });
  redirect("/");
}
