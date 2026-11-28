"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { crearClienteServidor } from "@/lib/supabase/server";
import { validarClaveNueva } from "@/lib/permisos";
import { validarDatosUsuario } from "./validacion";

const rolSchema = z.enum(["admin", "operario"]);

export async function crearUsuario(formulario: FormData) {
  const { user } = await exigirUsuario("admin");
  const datos = {
    nombre: formulario.get("nombre"),
    correo: formulario.get("correo"),
    rol: formulario.get("rol"),
    clave: formulario.get("clave"),
  };
  const errorValidacion = validarDatosUsuario(datos);
  const nombre = typeof datos.nombre === "string" ? datos.nombre.trim() : "";
  const correo = typeof datos.correo === "string" ? datos.correo.trim() : "";
  const rol = typeof datos.rol === "string" ? datos.rol : "";
  if (errorValidacion) {
    const parametros = new URLSearchParams({ error: "campo", campo: errorValidacion.campo, mensaje: errorValidacion.mensaje, nombre, correo, rol });
    redirect(`/usuarios?${parametros.toString()}`);
  }
  const admin = crearClienteAdmin();
  const { data, error } = await admin.auth.admin.createUser({
    email: correo,
    password: datos.clave as string,
    email_confirm: true,
    app_metadata: { debe_cambiar_clave: true },
  });
  if (error || !data.user) redirect("/usuarios?error=crear_auth");
  const supabase = await crearClienteServidor();
  const { error: errorPerfil } = await supabase.from("perfiles").insert({
    id: data.user.id,
    nombre,
    correo,
    rol: rol as "admin" | "operario",
    created_by: user.id,
  });
  if (errorPerfil) {
    const { error: errorBorrado } = await admin.auth.admin.deleteUser(
      data.user.id,
    );
    redirect(
      errorBorrado
        ? "/usuarios?error=crear_revertir"
        : "/usuarios?error=crear_perfil",
    );
  }
  redirect("/usuarios");
}

const edicionSchema = z.object({
  id: z.string().uuid(),
  nombre: z.string().trim().min(1, "Escribe el nombre del usuario."),
  correo: z.string().trim().email("Escribe un correo válido."),
});

// La cuenta superadministradora solo la puede modificar ella misma (también lo impide la base).
async function esCuentaProtegida(id: string, actual: string) {
  if (id === actual) return false;
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("perfiles").select("es_super").eq("id", id).maybeSingle();
  return Boolean(data?.es_super);
}

export async function editarUsuario(formulario: FormData) {
  const { user } = await exigirUsuario("admin");
  const datos = edicionSchema.safeParse({
    id: formulario.get("id"),
    nombre: formulario.get("nombre"),
    correo: formulario.get("correo"),
  });
  if (!datos.success) redirect("/usuarios?error=edicion_invalida");
  if (await esCuentaProtegida(datos.data.id, user.id)) redirect("/usuarios?error=protegida");
  const admin = crearClienteAdmin();
  const supabase = await crearClienteServidor();
  const { data: cuenta, error: errorLectura } = await admin.auth.admin.getUserById(datos.data.id);
  if (errorLectura || !cuenta.user) redirect("/usuarios?error=leer_auth");
  if (cuenta.user.email?.toLowerCase() !== datos.data.correo.toLowerCase()) {
    const { error } = await admin.auth.admin.updateUserById(datos.data.id, { email: datos.data.correo, email_confirm: true });
    if (error) redirect("/usuarios?error=actualizar_auth");
  }
  const { error } = await supabase.from("perfiles").update({ nombre: datos.data.nombre, correo: datos.data.correo }).eq("id", datos.data.id);
  if (error) {
    if (cuenta.user.email && cuenta.user.email.toLowerCase() !== datos.data.correo.toLowerCase()) {
      const { error: errorReversion } = await admin.auth.admin.updateUserById(datos.data.id, { email: cuenta.user.email, email_confirm: true });
      redirect(errorReversion ? "/usuarios?error=revertir_auth" : "/usuarios?error=actualizar_perfil");
    }
    redirect("/usuarios?error=actualizar_perfil");
  }
  redirect(`/usuarios?exito=editado${user.id === datos.data.id ? "&propio=1" : ""}`);
}

export async function actualizar(formulario: FormData) {
  const { user } = await exigirUsuario("admin");
  const id = String(formulario.get("id") ?? "");
  const accion = String(formulario.get("accion") ?? "");
  if (id === user.id && accion !== "activar")
    redirect("/usuarios?error=propia");
  if (await esCuentaProtegida(id, user.id)) redirect("/usuarios?error=protegida");
  const admin = crearClienteAdmin();
  const supabase = await crearClienteServidor();
  if (accion === "rol") {
    const rol = rolSchema.safeParse(formulario.get("rol"));
    if (!rol.success) redirect("/usuarios?error=rol_invalido");
    const { error } = await supabase
      .from("perfiles")
      .update({ rol: rol.data })
      .eq("id", id);
    if (error) redirect("/usuarios?error=actualizar_perfil");
  } else if (accion === "activar" || accion === "desactivar") {
    const activo = accion === "activar";
    const { error: errorPerfil } = await supabase
      .from("perfiles")
      .update({ activo })
      .eq("id", id);
    if (errorPerfil) redirect("/usuarios?error=actualizar_perfil");
    const { error: errorAuth } = await admin.auth.admin.updateUserById(id, {
      ban_duration: activo ? "none" : "876000h",
    });
    if (errorAuth) {
      const { error: errorReversion } = await supabase
        .from("perfiles")
        .update({ activo: !activo })
        .eq("id", id);
      redirect(
        errorReversion
          ? "/usuarios?error=revertir_perfil"
          : "/usuarios?error=actualizar_auth",
      );
    }
  } else if (accion === "clave") {
    const clave = String(formulario.get("clave") ?? "");
    if (validarClaveNueva(clave)) redirect("/usuarios?error=clave_invalida");
    const { data, error: errorLectura } =
      await admin.auth.admin.getUserById(id);
    if (errorLectura || !data.user) redirect("/usuarios?error=leer_auth");
    const { error } = await admin.auth.admin.updateUserById(id, {
      password: clave,
      app_metadata: { ...data.user.app_metadata, debe_cambiar_clave: true },
    });
    if (error) redirect("/usuarios?error=actualizar_auth");
  } else if (accion === "eliminar") {
    if (formulario.get("confirmar") !== "si") redirect("/usuarios?error=confirmar_eliminar");
    // Borrado lógico: el usuario desaparece de la lista y no puede volver a entrar,
    // pero TODO lo que registró (lotes, ventas, bajas…) se conserva con su nombre como autor.
    const { error: errorPerfil } = await supabase.from("perfiles").update({ activo: false, eliminado: true }).eq("id", id);
    if (errorPerfil) redirect("/usuarios?error=actualizar_perfil");
    const { error: errorAuth } = await admin.auth.admin.updateUserById(id, { ban_duration: "876000h" });
    if (errorAuth) {
      await supabase.from("perfiles").update({ activo: true, eliminado: false }).eq("id", id);
      redirect("/usuarios?error=actualizar_auth");
    }
    redirect("/usuarios?exito=eliminado");
  } else {
    redirect("/usuarios?error=accion_invalida");
  }
  const exito: Record<string, string> = { rol: "rol", activar: "activado", desactivar: "desactivado", clave: "clave" };
  redirect(`/usuarios?exito=${exito[accion] ?? "guardado"}`);
}
