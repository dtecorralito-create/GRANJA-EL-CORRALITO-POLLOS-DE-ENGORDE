import { redirect } from "next/navigation";
import { crearClienteServidor } from "./supabase/server";
import { puedeAcceder, type Rol } from "./permisos";

export async function obtenerPerfil() {
  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, perfil: null, supabase };
  const { data } = await supabase
    .from("perfiles")
    .select("id,nombre,correo,rol,activo,es_super,eliminado")
    .eq("id", user.id)
    .maybeSingle();
  return { user, perfil: data, supabase };
}
export async function exigirUsuario(rol?: Rol) {
  const { user, perfil, supabase } = await obtenerPerfil();
  if (!user) redirect("/login");
  const acceso = puedeAcceder(perfil as Parameters<typeof puedeAcceder>[0]);
  if (!acceso.ok) {
    redirect("/salir?motivo=inactiva");
  }
  if (rol && perfil?.rol !== rol) redirect("/?error=sin_permiso");
  return { user, perfil: perfil!, supabase };
}
