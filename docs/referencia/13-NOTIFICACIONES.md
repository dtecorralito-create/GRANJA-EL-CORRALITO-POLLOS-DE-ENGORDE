# 13 — Avisos y notificaciones

> **AVISO (2026-11-25):** el plan de trabajo vigente es **`PLAN-MVP.md`** (versión simplificada: una app web PWA, Supabase, TypeScript, sin offline ni push). Este documento queda como **referencia** de reglas, KPIs y pantallas; no hay que cumplirlo completo.

**Paquete `granja-erp` · Revisión 4 · 2026-11-25** · Enfoque: **proyecto nuevo desde cero** (documento 16) · Estado: **propuesta para aprobación** · Referencia de reglas: `granja-pollos-web` `main` = `0765e96`.

> **Estado:**
> - los **8 avisos** y sus preferencias **existen hoy**;
> - el **push** (**CB-5 / D6**), los **avisos guardados** con leídos y no leídos (**CB-13**) y las tablas
>   `dispositivos` / `notificaciones` son **propuestas sin aprobar**.

**Base:** los **8 tipos de aviso actuales** (`logica/control_v2.avisos`):
- sacrificio, tratamientos, pesaje, mortalidad, entregas, cobros, consejos y alimento;
- la versión sin dinero se usa para el operario;
- las preferencias por usuario están en `avisos_config`.

No se agregan tipos nuevos sin aprobación.

## 1. Qué avisos recibe cada rol y qué los genera
| Aviso (clave actual) | Qué lo genera | Admin | Operario | Push en Android | Campana (web y Android) |
|---|---|---|---|---|---|
| `sacrificio` | Lote cerca de su fecha de sacrificio (regla actual) | Sí | Sí | Sí (diario) | Sí |
| `tratamientos` | Tratamiento programado o en curso hoy; fin de retiro | Sí | Sí | Sí (diario) | Sí |
| `pesaje` | Lote sin control de peso reciente (regla actual) | Sí | Sí | Sí (diario) | Sí |
| `mortalidad` | Mortalidad sobre el límite (parámetros `MORT_*`) al registrar bajas | Sí | Sí | **Sí (en el momento)** | Sí |
| `entregas` | Ventas o encargos pendientes de entregar | Sí | Sí (las suyas) | Sí (diario) | Sí |
| `cobros` | Ventas con saldo pendiente | Sí | **No** (dinero) | Sí (diario) | Sí |
| `consejos` | Consejo del día según la etapa | Sí | Sí | **No** (solo campana, para no saturar) | Sí |
| `alimento` | Stock o días de alimento bajo el mínimo (`STOCK_MIN_LB`, `ALIMENTO_DIAS_MIN`) | Sí | Sí | Sí (en el momento y diario) | Sí |

**Notas:**
- "Regla actual" = los umbrales y condiciones exactos de `control_v2.avisos`. Se copian y se prueban con el golden master
  (matriz AVI-01).
- **Diario:** pg_cron lo calcula una vez al día (por ejemplo, 06:00, hora local, configurable) y genera un solo resumen por
  usuario y tipo.
- **En el momento:** lo genera la RPC que provoca el evento (por ejemplo, `rpc_bajas` → mortalidad alta).

## 2. Cómo funciona
1. **Generación:** la RPC o pg_cron inserta en `notificaciones(id, usuario_id, tipo, referencia, clave_unica, titulo,
   cuerpo, estado, intentos, creada_en)`. Solo la crea para los usuarios **activos** que tienen ese aviso **activado** en
   `avisos_config` y que pueden verlo por rol (`cobros` → solo admin).
2. **Envío:** un webhook de la base llama a la Edge Function `enviar-push`, que:
   - toma los tokens activos del usuario en `dispositivos(usuario_id, token, plataforma, app_version, activo, ultimo_uso)`;
   - envía por el servicio de push de Expo a FCM;
   - registra el resultado (`enviada`, `fallida`).
3. **Recepción:**
   - Android muestra la notificación **aunque la app esté cerrada** (FCM la entrega el sistema);
   - al tocarla, abre la pantalla correspondiente (por ejemplo, Mortalidad del lote L), **pidiendo sesión** si hace falta.
4. **Campana:** las mismas filas de `notificaciones` se ven en la campana de la web y de Android, como leídas o no leídas.
   **La campana es la fuente; el push es un aviso extra.**

## 3. Casos especiales
| Caso | Comportamiento |
|---|---|
| **App cerrada** | Llega igual (FCM), si el celular tiene conexión y permiso |
| **Sin permiso de notificaciones** (Android 13 o superior lo pide) | La app lo pide la primera vez explicando para qué; si se niega, **funciona igual**, muestra en la campana un aviso "Notificaciones desactivadas" con un botón para activarlas, y no se reintenta el push a ese dispositivo |
| **Celular sin internet** | FCM guarda la notificación y la entrega al reconectar (hasta unos días, según Google). Si ya no tiene sentido (por ejemplo, el consejo de ayer), se reemplaza por la más reciente del mismo tipo (`collapse_key` = tipo + lote). La campana se pone al día al reconectar |
| **El token cambia** (reinstalación, restauración o Google lo renueva) | La app escucha el cambio y actualiza `dispositivos` (upsert por dispositivo). Los tokens que FCM informa como inválidos se marcan `activo = false` automáticamente |
| **Usuario desactivado** | No se le generan notificaciones (filtro por `activo`), la Edge Function `admin-usuarios` desactiva sus tokens al desactivarlo, y `enviar-push` vuelve a verificar `activo` antes de enviar |
| **Cierre de sesión** | Se desactiva el token de ese dispositivo: no recibe notificaciones de esa cuenta |
| **Dos cuentas en el mismo celular** (una tras otra) | El token queda asociado solo a la cuenta con sesión abierta |
| **Usuario con la web y Android a la vez** | Push solo a Android; la campana, en los dos |
| **Silencio nocturno** (opcional) | Preferencia por usuario: horas sin push; los avisos quedan en la campana |

## 4. Cómo se evitan los duplicados
1. **En la base (garantizado):** **`clave_unica`** en `notificaciones` = `usuario + tipo + referencia (lote o venta) + fecha` (diarios) o `+ id_operacion`
   (en el momento), con un índice único. Si pg_cron corre dos veces o una RPC se reintenta, **no se crea otra fila**.
2. **En el envío (garantizado entre ejecuciones simultáneas):** `enviar-push` marca la fila como `enviando` antes de enviar (bloqueo `for update skip locked`) y como `enviada` al
   terminar: dos ejecuciones simultáneas no envían la misma.
3. El `collapse_key` por tipo y lote reemplaza en el celular las notificaciones viejas del mismo tema.
4. Los reintentos de envío solo se hacen sobre los errores temporales, con un máximo de 3 (§7).
5. **Límite (no garantizado):** si Expo aceptó el envío y la función se cayó **antes de guardar el ticket**, puede
   llegar un **duplicado** al celular, mitigado por el `tag` y el `collapse_key` (§7). La campana nunca duplica.

## 5. Contenido y privacidad
- **El push nunca lleva montos, datos de clientes ni de dinero.** Por ejemplo, "Lote L-2611: mortalidad alta hoy" o
  "Tienes 3 cobros pendientes", sin montos.
- El detalle se ve dentro de la app, con sesión y permisos.

## 6. Pruebas (documento 06)
- Push con la app cerrada.
- Sin permiso → la app funciona y lo indica.
- Celular sin red → llega al reconectar.
- Cambio de token → sigue llegando.
- Usuario desactivado → no recibe.
- pg_cron ejecutado dos veces → 1 sola notificación.
- El operario nunca recibe `cobros`.

---

## 7. Ciclo de vida de una notificación (revisión 3: estados, recuperación, reintentos y expiración)

**Estados de la fila en `notificaciones`:**

```
pendiente --> enviando --> aceptada_por_servicio --> entregada_al_proveedor --> (recibida_en_dispositivo) --> leida
    ^            |                 |                           |
    |            v                 v                           v
    +---- reintento <---- error temporal              error permanente --> fallida_definitiva
    |
    +---- (vence expira_en sin enviarse) --> expirada
```

| Estado | Significado | Quién lo marca |
|---|---|---|
| `pendiente` | Creada; espera su envío (o su reintento en `proximo_intento`) | RPC / pg_cron |
| `enviando` | Una ejecución de `enviar-push` la tomó (bloqueo `for update skip locked`); se guarda `enviando_desde` | `enviar-push` |
| `aceptada_por_servicio` | El servicio de push de Expo **aceptó** el envío y devolvió un "ticket". **No significa que llegó al celular** | `enviar-push` |
| `entregada_al_proveedor` | El "recibo" de Expo confirma que se entregó a **FCM** (Google). **Sigue sin garantizar** que el celular la mostró: puede estar apagado o sin conexión | Tarea de recibos (cada 15 min) |
| `recibida_en_dispositivo` | **Opcional, sin garantía:** la app avisa a la base cuando procesa la notificación. Si la app estaba cerrada, Android la muestra **sin despertar la app**, y este estado puede no llegar nunca. No se usa para decidir reintentos | App |
| `leida` | El usuario la abrió o la marcó leída en la campana | App |
| `fallida_definitiva` | 3 intentos fallidos o error permanente (`DeviceNotRegistered`, token inválido) | `enviar-push` / tarea de recibos |
| `expirada` | Pasó `expira_en` sin enviarse; **ya no se envía**, pero sigue visible en la campana | Tarea de limpieza |

**Diferencia clave:**
- **"Aceptada por el servicio"** y **"entregada al proveedor"** son confirmaciones **del lado del servidor**.
- **"Recibida en el dispositivo"** no se puede garantizar.
- Por eso **la campana** (que se sincroniza al abrir la app) es la fuente confiable, y el push es un aviso adicional.

**Recuperación de las que quedan en `enviando`:**
- si la Edge Function se cae a mitad, la fila queda en `enviando`;
- una **tarea pg_cron cada 5 minutos** devuelve a `pendiente` toda fila con `enviando_desde` de **más de 5 minutos**, sin
  contar ese intento como fallo de entrega;
- antes de reenviar, `enviar-push` verifica que la fila **no tenga ya un `ticket_id`**. Si lo tiene, no reenvía: pasa a
  consultar el recibo. **Esto solo evita el duplicado si el `ticket_id` llegó a guardarse.**

**Escenario sin garantía (revisión 3): Expo acepta el envío, pero la Edge Function se interrumpe antes de guardar el
`ticket_id`.**
- **Qué pasa:** la notificación **ya salió** hacia el celular, pero la base no lo sabe. La fila queda en `enviando` sin
  ticket. A los 5 minutos la recuperación la devuelve a `pendiente`, y el siguiente intento **la envía de nuevo**.
- **Conclusión honesta:** en ese escenario **no se puede garantizar** que no haya duplicado.
  - El sistema es de entrega **"al menos una vez"**: se prefiere un aviso repetido a uno perdido.
  - Ni Expo ni FCM permiten preguntar después "¿ya envié esto?" sin el ticket.
- **Cómo se reduce el efecto (sin garantía absoluta):**
  1. Cada envío lleva el **id de la notificación como `tag` de Android** y un `collapse_key` por tipo y lote. Si los dos
     llegan, Android **reemplaza** el primero por el segundo en la bandeja, y el usuario normalmente ve **una sola**.
     Puede notar dos sonidos o vibraciones, y si el celular tiene una configuración de bandeja distinta, puede verlas
     por separado.
  2. La app, cuando está abierta o procesa la notificación, **ignora** un id que ya mostró.
  3. La **campana** usa la fila de la base: ahí **nunca hay duplicado**, porque la fila es una sola (`clave_unica`).
  4. Para que el hueco sea mínimo, la función guarda el `ticket_id` **inmediatamente** después de la respuesta de Expo,
     antes de cualquier otro paso. Se envía de a una notificación por llamada, o se guardan los tickets en el mismo paso
     del lote.
- **Riesgo residual:** R-24 (bajo).

**Control de reintentos:**
- **máximo 3 intentos**, con espera creciente: 1 min · 5 min · 30 min (`proximo_intento`);
- solo se reintentan los **errores temporales** (tiempo agotado, 5xx, límite de envíos);
- los **errores permanentes** (`DeviceNotRegistered`, credenciales inválidas) **no se reintentan**:
  - `DeviceNotRegistered` → el token pasa a `activo = false`;
  - credenciales inválidas → alerta al admin, por mantenimiento.
- Al tercer fallo → `fallida_definitiva`, con el motivo guardado.

**Expiración (`expira_en`):**
| Tipo | Expira |
|---|---|
| Diarios (`sacrificio`, `tratamientos`, `pesaje`, `entregas`, `cobros`, `alimento` diario) | A las 23:59 del mismo día |
| En el momento (`mortalidad`, `alimento` bajo) | 24 h |

- Una notificación vencida **no se envía por push**, aunque quede pendiente. Sigue en la campana hasta que se lee o se
  limpia (30 días).
- Además, el `collapse_key` hace que el celular muestre solo la más reciente de cada tipo y lote.

**Limpieza:** pg_cron diario borra las notificaciones `leida`, `expirada` y `fallida_definitiva` de más de **30 días**. La
auditoría de envíos queda en los registros de la Edge Function.

**Dependencias:**
- todo este ciclo depende de **CB-5 / D6** (push);
- si solo se aprueba la **campana guardada** (**CB-13**), se usan los estados `pendiente`, `leida` y `expirada`, sin
  envío.

## 8. Pruebas agregadas (añadido en la revisión 3)
- Matar `enviar-push` **después** de guardar el ticket → vuelve a `pendiente`, **no se reenvía** (consulta el recibo).
- Matar `enviar-push` **entre** la aceptación de Expo y el guardado del ticket → se reenvía. **Se acepta** que el
  celular reciba dos envíos, y la prueba verifica que la bandeja muestre **una sola** notificación (mismo `tag`) y la
  campana una sola fila.
- Error temporal simulado → 3 intentos con su espera → `fallida_definitiva`.
- `DeviceNotRegistered` → token inactivo, sin reintentos.
- Notificación diaria pendiente a las 23:59 → `expirada`, no se envía al día siguiente.
- Estados "aceptada", "entregada" y "leída" reflejados correctamente; "recibida" nunca se exige.
