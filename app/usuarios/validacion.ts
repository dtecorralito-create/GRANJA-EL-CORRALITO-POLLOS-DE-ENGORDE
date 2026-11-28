import { z } from "zod";
import { validarClaveNueva } from "@/lib/permisos";

export type CampoUsuario = "nombre" | "correo" | "rol" | "clave";
export type ErrorUsuario = { campo: CampoUsuario; mensaje: string };

export function validarDatosUsuario(datos: {
  nombre: unknown;
  correo: unknown;
  rol: unknown;
  clave: unknown;
}): ErrorUsuario | null {
  const nombre = z.string().trim().safeParse(datos.nombre);
  if (!nombre.success || !nombre.data)
    return { campo: "nombre", mensaje: "Escribe el nombre del usuario." };
  const correo = z.string().trim().email().safeParse(datos.correo);
  if (!correo.success)
    return { campo: "correo", mensaje: "Escribe un correo válido." };
  const rol = z.enum(["admin", "operario"]).safeParse(datos.rol);
  if (!rol.success)
    return { campo: "rol", mensaje: "Selecciona un rol válido." };
  const clave = z.string().safeParse(datos.clave);
  const errorClave = clave.success
    ? validarClaveNueva(clave.data)
    : "Escribe una contraseña temporal válida.";
  if (errorClave) return { campo: "clave", mensaje: errorClave };
  return null;
}
