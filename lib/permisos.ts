export type Rol = "admin" | "operario";
export type Perfil = {
  id: string;
  nombre: string;
  correo: string;
  rol: Rol;
  activo: boolean;
};
export function puedeAcceder(
  perfil: Perfil | null,
  rolRequerido?: Rol,
):
  | { ok: true }
  | {
      ok: false;
      motivo: "sin_sesion" | "inactivo" | "sin_permiso" | "rol_invalido";
    } {
  if (!perfil) return { ok: false, motivo: "sin_sesion" };
  if (perfil.rol !== "admin" && perfil.rol !== "operario")
    return { ok: false, motivo: "rol_invalido" };
  if (!perfil.activo) return { ok: false, motivo: "inactivo" };
  if (rolRequerido === "admin" && perfil.rol !== "admin")
    return { ok: false, motivo: "sin_permiso" };
  return { ok: true };
}
export const SESION_MAX_MS = 8 * 60 * 60 * 1000;
export function sesionVencida(
  inicioMs: number | null,
  ahoraMs: number,
): boolean {
  return inicioMs === null || ahoraMs - inicioMs >= SESION_MAX_MS;
}
export function decidirRedireccion({
  hayUsuario,
  debeCambiarClave,
  inicioMs,
  ahoraMs,
  ruta,
}: {
  hayUsuario: boolean;
  debeCambiarClave: boolean;
  inicioMs: number | null;
  ahoraMs: number;
  ruta: string;
}): string | null {
  if (
    ["/login", "/cuenta-inactiva", "/salir", "/manifest.webmanifest", "/sw.js"].includes(
      ruta,
    ) ||
    ruta.startsWith("/icono") ||
    ruta.startsWith("/_next")
  )
    return null;
  if (!hayUsuario) return "/login";
  if (sesionVencida(inicioMs, ahoraMs)) return "/salir?motivo=vencida";
  if (debeCambiarClave && ruta !== "/cambiar-clave") return "/cambiar-clave";
  return null;
}
export function validarClaveNueva(clave: string): string | null {
  if (clave.length < 8)
    return "La contraseña debe tener al menos 8 caracteres.";
  if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(clave) || !/[0-9]/.test(clave))
    return "La contraseña debe incluir letras y números.";
  return null;
}
