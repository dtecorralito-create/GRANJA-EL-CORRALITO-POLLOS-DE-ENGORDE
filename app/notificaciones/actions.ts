"use server";
import "server-only";
import webpush from "web-push";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { elegirDestinatarios, suscripcionVencida, validarAviso, type Suscripcion } from "@/lib/notificaciones";

export async function enviarAviso(formulario: FormData) {
  const { perfil, supabase } = await exigirUsuario("admin");
  if (!perfil.es_super) redirect("/?error=sin_permiso");

  const validacion = validarAviso({ titulo: formulario.get("titulo"), mensaje: formulario.get("mensaje"), enlace: formulario.get("enlace") });
  if (!validacion.ok) redirect(`/notificaciones?error=${encodeURIComponent(validacion.error)}`);
  const destino = String(formulario.get("destino") ?? "todos");

  const publica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privada = process.env.VAPID_PRIVATE_KEY;
  if (!publica || !privada) redirect(`/notificaciones?error=${encodeURIComponent("Faltan las claves de notificaciones en Vercel (VAPID).")}`);
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@granja-el-corralito.app", publica!, privada!);

  // RLS: el superadministrador puede leer los teléfonos de todos.
  const { data } = await supabase.from("push_suscripciones").select("id,usuario,endpoint,p256dh,auth,perfiles!inner(rol,activo,eliminado)");
  const subs: Suscripcion[] = (data ?? []).map((fila) => {
    const p = (Array.isArray(fila.perfiles) ? fila.perfiles[0] : fila.perfiles) as { rol: string; activo: boolean; eliminado: boolean };
    return { id: fila.id, usuario: fila.usuario, endpoint: fila.endpoint, p256dh: fila.p256dh, auth: fila.auth, rol: p.rol, activo: p.activo, eliminado: p.eliminado };
  });
  const destinatarios = elegirDestinatarios(subs, destino);
  const carga = JSON.stringify({ titulo: validacion.datos.titulo, mensaje: validacion.datos.mensaje, url: validacion.datos.enlace });

  const resultados = await Promise.allSettled(
    destinatarios.map((s) => webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, carga, { TTL: 60 * 60 * 24 })),
  );
  const vencidas = destinatarios.filter((_, i) => {
    const r = resultados[i];
    return r.status === "rejected" && suscripcionVencida((r.reason as { statusCode?: number })?.statusCode);
  });
  if (vencidas.length) await supabase.from("push_suscripciones").delete().in("id", vencidas.map((s) => s.id));
  const enviados = resultados.filter((r) => r.status === "fulfilled").length;

  await supabase.from("avisos_enviados").insert({
    titulo: validacion.datos.titulo,
    mensaje: validacion.datos.mensaje,
    destino,
    enlace: validacion.datos.enlace,
    enviados,
    fallidos: destinatarios.length - enviados,
  });
  redirect(`/notificaciones?enviados=${enviados}&fallidos=${destinatarios.length - enviados}`);
}
