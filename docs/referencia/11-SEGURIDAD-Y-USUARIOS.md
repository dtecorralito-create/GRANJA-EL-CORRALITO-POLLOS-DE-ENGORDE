# 11 — Seguridad y usuarios (detalle)

> **AVISO (2026-11-25):** el plan de trabajo vigente es **`PLAN-MVP.md`** (versión simplificada: una app web PWA, Supabase, TypeScript, sin offline ni push). Este documento queda como **referencia** de reglas, KPIs y pantallas; no hay que cumplirlo completo.

**Paquete `granja-erp` · Revisión 4 · 2026-11-25** · Enfoque: **proyecto nuevo desde cero** (documento 16) · Estado: **propuesta para aprobación** · Referencia de reglas: `granja-pollos-web` `main` = `0765e96`.

- **Comportamiento ACTUAL:** verificado en el código de `granja-pollos-web` (`datos/auth.py`, `paginas/usuarios.py`,
  `app.py`, `datos/servicio.py`, commits `64ebf3e` y `0765e96`).
- **Comportamiento PROPUESTO:** se marca **"= igual"** cuando no cambia y **"CAMBIO (CB-n)"** cuando cambia. Todo cambio
  necesita aprobación (documento 08).

## 1. Inicio de sesión
| Aspecto | Actual | Propuesto (Web) | Propuesto (Android) |
|---|---|---|---|
| Método | Correo + contraseña (Supabase Auth) | = igual | = igual |
| Registro público | No (lo crea el admin) | = igual (registro desactivado en el panel) | = igual |
| Comprobación del perfil al entrar | Rechaza un perfil ausente, ilegible, desactivado o con rol inválido, y cierra la sesión de Supabase (`64ebf3e`) | = igual (en el servidor de Next.js, antes de mostrar nada) | = igual (al entrar y al abrir la app) |
| Mensaje de error | "Escribe tu correo y contraseña" / credenciales incorrectas, sin revelar si el correo existe | = igual | = igual |
| Demo sin base de datos | `GRANJA_DEMO=1`, entra como admin u operario de ejemplo | Solo en el ambiente de desarrollo (**D15**) | Solo en las compilaciones de prueba (**D15**) |

## 2. Persistencia y duración de la sesión
**Actual:**
- **Límite absoluto de 8 horas** desde el inicio de sesión (`_DURACION_SESION = 8*60*60`).
- El refresh token se guarda en una cookie **firmada con HMAC** (F2-5). La cookie la escribe el navegador y **es legible
  por JavaScript** (riesgo documentado).
- El access token (~1 h) se renueva solo, dentro de esas 8 horas.
- Cada pantalla relee el rol y el estado activo, con una caché de 15 s (`64ebf3e`).

**Propuesto:**
| Aspecto | Web | Android |
|---|---|---|
| Duración máxima | **8 horas absolutas = igual.** La hora de inicio se guarda en una cookie httpOnly; el middleware cierra la sesión al cumplirse | **8 horas absolutas = igual** (por defecto). Alternativa **D16**: sesión de 7 días con bloqueo por huella o PIN al abrir |
| Dónde se guarda | Cookie **httpOnly, Secure, SameSite=Lax** (`@supabase/ssr`). **CAMBIO (CB-7):** JavaScript ya no puede leerla, lo que corrige el riesgo actual | **SecureStore** (Android Keystore, cifrado) |
| Renovación | Automática dentro del límite | Automática dentro del límite |
| Revalidar el rol y el estado activo | En cada petición del servidor (middleware) y **en cada RPC** (la base manda) | En cada RPC; además, al abrir la app y al volver a primer plano |
| Cambio de rol | Se aplica en la siguiente petición = igual (hoy, como máximo en 15 s) | = igual |

**Conflicto con el modo sin conexión (D16):**
- Si las 8 horas se cumplen **sin internet**, Supabase no permite volver a entrar (hace falta conexión).
- **Propuesta:**
  - la app deja **seguir capturando** registros del galpón en la cola local, desbloqueando con huella o PIN del dispositivo;
  - **no envía nada** hasta que el **mismo usuario** vuelva a iniciar sesión con conexión;
  - nada se envía con la identidad de otro.
- Necesita tu aprobación (D16).

## 3. Cierre de sesión
| Situación | Comportamiento |
|---|---|
| El usuario pulsa "Cerrar sesión" | Web: se borra la cookie y se revoca el refresh token. Android: igual, más se borra el token push del dispositivo (deja de recibir) y la caché de datos |
| **Hay pendientes sin enviar (Android)** | Aviso: "Tienes N registros sin enviar". Opciones: **Enviar ahora** (si hay red) o **Cerrar igual**: los pendientes quedan **cifrados y guardados a nombre de ese usuario**, y se enviarán cuando vuelva a entrar en ese celular. Otro usuario no los ve ni los envía |
| Cambio de cuenta en el mismo celular | Igual que el cierre de sesión. La cola de cada usuario es independiente |
| Cuenta desactivada por el admin | En la siguiente acción, la base rechaza y la app cierra la sesión: "Tu cuenta fue desactivada" = igual (`0765e96`). Se revocan sus sesiones (Edge Function) |
| 8 horas cumplidas | Se cierra la sesión = igual |

## 4. Contraseñas
| Aspecto | Actual | Propuesto |
|---|---|---|
| Contraseña temporal al crear | La pone el admin; la persona debe cambiarla al primer ingreso (`debe_cambiar_clave`) | = igual (la marca va en `app_metadata`, que el usuario no puede editar) |
| Cambio obligatorio | Pantalla que bloquea todo hasta cambiarla | = igual en las dos apps |
| Reglas | Mínimo 8 caracteres con letras y números (la regla de Supabase y el mensaje de la app) | = igual. **Opcional (CB-8):** subir a 10 caracteres |
| Cambio voluntario | El usuario cambia su contraseña (`cambiar_contrasena`) | = igual |
| **"Olvidé mi contraseña"** | **No existe:** el admin restablece con una contraseña temporal y la marca de cambio | = igual (el admin restablece). **Opcional (CB-9):** recuperación por correo (requiere configurar SMTP). Decisión D17 |

## 5. Administración de usuarios (solo admin)
Igual que hoy, pero hecho por la Edge Function `admin-usuarios`, que verifica que quien llama es **administrador activo**
antes de usar la clave de servicio.

| Acción | Actual | Propuesto |
|---|---|---|
| Crear (nombre, correo, rol, contraseña temporal, sin confirmar el correo) | `auth.admin.create_user` + perfil | = igual |
| Cambiar el rol o el estado activo | Update de `perfiles` | = igual + **revocar sesiones** al desactivar + borrar sus tokens push |
| Restablecer la contraseña | Temporal + `debe_cambiar_clave` | = igual |
| Correo ya existente | "Ese correo ya tiene una cuenta…" | = igual |
| Toda cuenta nueva nace como operario activo (trigger), sin admin automático por correo | v3 + `64ebf3e` | = igual |
| Borrar un usuario | No se borra (se desactiva) | = igual: **nunca se borra**, para conservar `created_by` del historial |

## 6. Roles, permisos y bloqueo de desactivados
- **Roles:** `admin` y `operario` = igual. La matriz completa está en el documento 04.
- **Tres capas:**
  1. la interfaz oculta;
  2. RLS filtra la lectura;
  3. las RPC validan la escritura.
- **Solo las capas 2 y 3 son seguridad.**
- **Usuario desactivado:**
  - `exigir_usuario_activo()` al inicio de **cada** RPC;
  - RLS con `usuario_activo()` (v10) en las tablas que aún permiten escritura directa;
  - Edge Function: revoca las sesiones y borra los tokens push.

## 7. Protección de los datos financieros
- **El operario nunca recibe columnas de dinero:**
  - lee vistas sin dinero (`v_lotes_op`, `v_mov_alimento_op`, `v_sanidad_op`) y RPC de lectura que omiten los KPIs 9–17;
  - **sin acceso:** `gastos`, `capital`, `pagos_venta`, `ingresos`, `lotes_cerrados`.
- **Prueba obligatoria:** se inspecciona la **respuesta HTTP** con el token del operario y no debe contener campos de
  dinero. No basta con revisar la pantalla.
- **Android:** la caché local del operario no tiene dinero. La del admin se cifra (documento 12 §3).
- **Reportes:** se generan con los datos que el rol puede ver.

## 8. Seguridad de las comunicaciones
- **Transporte:** solo HTTPS/TLS (Supabase y Vercel lo imponen). En Android, `usesCleartextTraffic = false`.
- **Web:**
  - cabeceras de seguridad: CSP, HSTS, `X-Frame-Options: DENY` y `Referrer-Policy`;
  - cookies `Secure`;
  - protección CSRF de las Server Actions (Next.js la incluye).
- **Push:** el contenido **sin datos de dinero ni personales**, por ejemplo "Mortalidad alta en L-2611". El detalle se ve
  dentro de la app, con sesión.

## 9. Credenciales y secretos
| Secreto | Dónde vive | Nunca en |
|---|---|---|
| Clave de servicio de Supabase | Secretos de las Edge Functions | Repositorio, Vercel, APK, CI de las apps |
| URL + clave anon | Variables de Vercel y de EAS (son públicas por diseño) | — |
| Credenciales de Firebase (FCM) | Credenciales de EAS / Expo push | Repositorio |
| Keystore de Android | EAS + respaldo en tu gestor de contraseñas | Repositorio, correo |
| Cadena de conexión de la base (respaldos) | Secretos de GitHub Actions (D18) | Código |

**Controles del CI:**
- escaneo de secretos (gitleaks);
- búsqueda de `service_role` en los bundles de la web y de la APK;
- `.gitignore` con `.env*` y `*.keystore`.

**Rotación:** si se sospecha una fuga, se rotan en el panel de Supabase y se vuelve a desplegar. El procedimiento queda
en `docs/OPERACION.md`.

## 10. Control de acceso desde la web y desde Android
- **Las mismas cuentas, los mismos permisos y la misma base:** no hay permisos "de la web" ni "de Android".
- **Una cuenta puede tener sesión en la web y en Android a la vez.** Cada sesión se valida por separado, y al desactivar la
  cuenta se cortan todas.
- **Versión mínima** (tabla `config_app`, **propuesta CB-12**): una app desactualizada no puede escribir y se le pide actualizar.
