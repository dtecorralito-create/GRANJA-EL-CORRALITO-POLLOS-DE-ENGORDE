// Reglas puras de los avisos al celular.

export type Suscripcion = { id: number; usuario: string; endpoint: string; p256dh: string; auth: string; rol: string; activo: boolean; eliminado: boolean };

export type Destino = "todos" | "operario" | "admin" | string; // string = id de un usuario

// Teléfonos que deben recibir el aviso: solo usuarios activos y no eliminados.
export function elegirDestinatarios(subs: Suscripcion[], destino: Destino): Suscripcion[] {
  return subs.filter((s) => {
    if (!s.activo || s.eliminado) return false;
    if (destino === "todos") return true;
    if (destino === "operario" || destino === "admin") return s.rol === destino;
    return s.usuario === destino;
  });
}

export type DatosAviso = { titulo: string; mensaje: string; enlace: string };

export function validarAviso(entrada: { titulo: unknown; mensaje: unknown; enlace: unknown }): { ok: true; datos: DatosAviso } | { ok: false; error: string } {
  const titulo = String(entrada.titulo ?? "").trim();
  const mensaje = String(entrada.mensaje ?? "").trim();
  const enlace = String(entrada.enlace ?? "/").trim() || "/";
  if (!titulo) return { ok: false, error: "Escribe un título." };
  if (titulo.length > 80) return { ok: false, error: "El título admite hasta 80 caracteres." };
  if (!mensaje) return { ok: false, error: "Escribe el mensaje." };
  if (mensaje.length > 300) return { ok: false, error: "El mensaje admite hasta 300 caracteres." };
  // Solo enlaces internos de la app (nunca a otros sitios).
  if (!enlace.startsWith("/") || enlace.startsWith("//")) return { ok: false, error: "El enlace debe ser una pantalla de la app." };
  return { ok: true, datos: { titulo, mensaje, enlace } };
}

// Un teléfono que respondió 404 o 410 ya no existe (app desinstalada o permiso quitado).
export function suscripcionVencida(codigo: number | undefined): boolean {
  return codigo === 404 || codigo === 410;
}
