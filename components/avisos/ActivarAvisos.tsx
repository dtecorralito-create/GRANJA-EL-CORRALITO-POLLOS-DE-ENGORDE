"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { clienteNavegador } from "@/lib/supabase/client";

type Estado = "cargando" | "no-soportado" | "bloqueado" | "inactivo" | "activo" | "falta-instalar";

function claveAUint8(base64: string) {
  const relleno = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + relleno).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  return Uint8Array.from([...bin].map((c) => c.charCodeAt(0)));
}

// Activa o desactiva las notificaciones en ESTE teléfono o computadora.
export function ActivarAvisos() {
  const [estado, setEstado] = useState<Estado>("cargando");
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
        setEstado(ios ? "falta-instalar" : "no-soportado");
        return;
      }
      if (Notification.permission === "denied") return setEstado("bloqueado");
      const registro = await navigator.serviceWorker.register("/sw.js");
      const sub = await registro.pushManager.getSubscription();
      setEstado(sub ? "activo" : "inactivo");
    })().catch(() => setEstado("no-soportado"));
  }, []);

  async function activar() {
    setMensaje("");
    try {
      const permiso = await Notification.requestPermission();
      if (permiso !== "granted") return setEstado(permiso === "denied" ? "bloqueado" : "inactivo");
      const clave = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!clave) throw new Error("Falta configurar las claves de notificaciones en el servidor.");
      const registro = await navigator.serviceWorker.register("/sw.js");
      const sub = (await registro.pushManager.getSubscription()) ?? (await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: claveAUint8(clave) }));
      const json = sub.toJSON();
      const supabase = clienteNavegador();
      const { data: sesion } = await supabase.auth.getUser();
      if (!sesion.user) throw new Error("Inicia sesión de nuevo para activar los avisos.");
      await supabase.from("push_suscripciones").delete().eq("endpoint", sub.endpoint);
      const { error } = await supabase.from("push_suscripciones").insert({
        usuario: sesion.user.id,
        endpoint: sub.endpoint,
        p256dh: json.keys?.p256dh ?? "",
        auth: json.keys?.auth ?? "",
        dispositivo: navigator.userAgent.slice(0, 160),
      });
      if (error) throw new Error("No se pudo guardar este teléfono. Inténtalo de nuevo.");
      setEstado("activo");
      setMensaje("Listo: este teléfono recibirá los avisos de la granja.");
    } catch (e) {
      setMensaje(e instanceof Error ? e.message : "No se pudieron activar los avisos.");
    }
  }

  async function desactivar() {
    try {
      const registro = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await registro?.pushManager.getSubscription();
      if (sub) {
        await clienteNavegador().from("push_suscripciones").delete().eq("endpoint", sub.endpoint);
        await sub.unsubscribe();
      }
      setEstado("inactivo");
      setMensaje("Este teléfono ya no recibirá avisos.");
    } catch {
      setMensaje("No se pudieron desactivar los avisos.");
    }
  }

  const textos: Record<Estado, string> = {
    cargando: "Revisando…",
    "no-soportado": "Este navegador no permite notificaciones. Usa Chrome en Android o la app instalada.",
    "falta-instalar": "En iPhone: instala la app (Compartir › Agregar a inicio), ábrela desde el ícono y vuelve aquí.",
    bloqueado: "Las notificaciones están bloqueadas. Actívalas en los ajustes del navegador para este sitio.",
    inactivo: "Recibe en este teléfono los avisos que envía el administrador.",
    activo: "Este teléfono recibe los avisos de la granja.",
  };

  return (
    <section className="tarjeta space-y-3 p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">{estado === "activo" ? <Bell size={20} /> : <BellOff size={20} />}</span>
        <div><h2 className="text-base font-semibold text-gray-900">Avisos en este teléfono</h2><p className="text-sm text-gray-700">{textos[estado]}</p></div>
      </div>
      {estado === "inactivo" && <button type="button" onClick={activar} className="min-h-12 w-full rounded-full bg-primary font-semibold text-primary-foreground">Activar avisos</button>}
      {estado === "activo" && <button type="button" onClick={desactivar} className="min-h-12 w-full rounded-full border border-gray-300 bg-card font-semibold text-gray-900">Desactivar avisos</button>}
      {mensaje && <p className="text-sm text-gray-800" role="status">{mensaje}</p>}
    </section>
  );
}
