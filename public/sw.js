// Service worker de Granja El Corralito: recibe las notificaciones y abre la app al tocarlas.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let datos = {};
  try {
    datos = event.data ? event.data.json() : {};
  } catch {
    datos = { titulo: "Granja El Corralito", mensaje: event.data ? event.data.text() : "" };
  }
  const titulo = datos.titulo || "Granja El Corralito";
  event.waitUntil(
    self.registration.showNotification(titulo, {
      body: datos.mensaje || "",
      icon: "/icono.svg",
      badge: "/icono.svg",
      data: { url: datos.url || "/" },
      tag: datos.tag || undefined,
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((ventanas) => {
      for (const ventana of ventanas) {
        if (ventana.url.startsWith(self.location.origin) && "focus" in ventana) {
          ventana.navigate(url);
          return ventana.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
