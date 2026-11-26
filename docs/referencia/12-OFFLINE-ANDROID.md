# 12 — Funcionamiento sin conexión en Android

> **AVISO (2026-11-25):** el plan de trabajo vigente es **`PLAN-MVP.md`** (versión simplificada: una app web PWA, Supabase, TypeScript, sin offline ni push). Este documento queda como **referencia** de reglas, KPIs y pantallas; no hay que cumplirlo completo.

**Paquete `granja-erp` · Revisión 4 · 2026-11-25** · Enfoque: **proyecto nuevo desde cero** (documento 16) · Estado: **propuesta para aprobación** · Referencia de reglas: `granja-pollos-web` `main` = `0765e96`.

> **Estado:** todo este documento describe una **propuesta** que depende de **CB-6** (cola offline), **CB-1**
> (idempotencia), **D4** (alcance), **D16** y **CB-14**. Hoy la app **no** funciona sin conexión.

El diagrama del proceso está en el documento 10 §2. **La web siempre trabaja con conexión.**

**Regla base:** con conexión, la web y Android tienen **exactamente las mismas capacidades**. Sin conexión, Android solo
permite lo que se indica aquí.

## 1. Qué se puede hacer sin conexión (propuesta D4)
| Operación | Sin conexión | Motivo |
|---|---|---|
| Ver lotes activos, su tarjeta, sus últimos registros, la curva y "cuánto darles" | **Sí** (última copia descargada, con la fecha de actualización visible) | Consulta en el galpón |
| Registro diario: **crear** | **Sí** | Galpón |
| Bajas / mortalidad: **crear** | **Sí** | Galpón |
| Control de peso: **crear** | **Sí** | Galpón |
| Pesaje pre-venta: **agregar pesos** | **Sí** | Galpón |
| Entrega de alimento al lote: **crear** | **Sí** (el stock lo valida la base al enviar) | Galpón |
| Sanidad: **crear** el registro (sin costo si es operario) | **Sí** | Galpón |
| Guías, consejos, calculadora | **Sí** (contenido incluido en la app) | Sin datos del servidor |
| **Editar o borrar** cualquier registro | **No** (requiere conexión) | Evita conflictos sobre datos que otro pudo cambiar |
| Ventas, cobros, gastos, ingresos, capital, Kárdex | **No** | Dinero: exige validar con datos al día |
| Autorizar o anular ventas, cerrar o reabrir lotes, crear lotes | **No** | Reglas que dependen del estado actual |
| Usuarios, parámetros, curva | **No** | Administración |
| KPIs y reportes | Solo ver la última copia (no se generan reportes nuevos) | Se calculan en la base |

## 2. Qué se guarda en el celular
| Dato | Contenido | Quién |
|---|---|---|
| Caché de lectura | Lotes activos (sin dinero para el operario), últimos 30 días de registros por lote, curva de referencia, parámetros necesarios, catálogos | Cada usuario, la suya |
| **Cola de operaciones** | `id_operacion` (UUID), `usuario_id`, `nº de orden`, `rpc`, `datos`, `creado_en_dispositivo`, `estado`, `intentos`, `ultimo_error` | Cada usuario, la suya |
| Copia de la respuesta | Lo que devolvió la base al enviar (para mostrarlo) | — |
| Sesión | En SecureStore (no en SQLite) | — |

**No se guarda en el celular:**
- contraseñas;
- la clave de servicio;
- datos de otros usuarios;
- dinero en la caché del operario.

## 3. Protección de los datos en el celular
- **SQLite cifrado** (SQLCipher, que expo-sqlite admite). La clave de cifrado se genera al azar y se guarda en
  **SecureStore** (Android Keystore).
- `android:allowBackup = false`, para que los datos no salgan en las copias de Google.
- **Al cerrar sesión:** se borra la caché de lectura. La **cola pendiente** se conserva cifrada a nombre del usuario (ver
  el §6) y **se borra solo si el usuario la descarta** o tras enviarse.
- **Bloqueo de la app** con huella o PIN del sistema (opcional, D16).
- **Si roban el celular:** el admin desactiva la cuenta; la cola no se puede enviar; los datos quedan cifrados.

## 4. Cómo se identifican los pendientes
- **Indicador fijo** arriba: "Al día" · "Sin conexión · 3 pendientes" · "Enviando…" · "2 requieren revisión".
- **Cada registro pendiente** muestra un ícono de reloj, y los que requieren revisión, un ícono de alerta con el mensaje de
  la base.
- **Pantalla "Pendientes"** con la lista: fecha, tipo, lote, estado y acciones (reintentar, corregir, descartar).
- **Aviso** si hay pendientes con más de 24 h sin enviar.

## 5. Cómo se evitan los duplicados
1. Cada operación nace en el celular con un **`id_operacion` UUID** que **no cambia** aunque se reintente.
2. La base guarda cada `id_operacion` procesado en la tabla `operaciones`, con clave única y su resultado.
3. Si llega dos veces, la base **no la vuelve a ejecutar** y devuelve el resultado guardado.
4. Además, los ids de las filas (formato R3) se generan en el celular y la base los protege con su clave primaria.
5. **Prueba obligatoria:** forzar 5 reenvíos de la misma operación produce **1 sola fila**.

## 6. Conflictos
| Caso | Qué pasa |
|---|---|
| **Dos usuarios registran bajas** del mismo lote (uno sin conexión) | Se aplican en el orden en que **llegan a la base**. La base bloquea el lote y valida las aves vivas en cada una. Si la segunda dejaría el lote en negativo, se rechaza → "Requiere revisión". **Nunca se pisan datos:** las bajas se suman, no se reemplazan |
| Entregas de alimento simultáneas | La base valida el stock con bloqueo por tipo de alimento (CB-2). La que excede se rechaza |
| Alguien **edita** un registro que otro tiene pendiente | No ocurre: editar exige conexión y los pendientes son **nuevos** registros |
| **Se cierra el lote** mientras hay pendientes | Al enviar, la base rechaza ("El lote L está cerrado…") → "Requiere revisión". El usuario puede **descartar** o pedir al admin que **reabra** y reintentar. El rechazo queda en la auditoría, así que el admin sabe que hubo datos de campo después del cierre |
| El registro tiene una fecha anterior a otros ya enviados | Se acepta si las reglas lo permiten; la base recalcula (por ejemplo, los controles de peso, A3) |
| Cambian los parámetros o la curva mientras se está sin conexión | El registro se guarda; los análisis los recalcula la base con los valores vigentes |

## 7. Cierre de sesión o cambio de cuenta
- **Antes de cerrar sesión con pendientes:** aviso con "Enviar ahora" o "Cerrar igual".
- **"Cerrar igual":**
  - la cola queda **a nombre de ese usuario**, cifrada;
  - se envía solo cuando **ese mismo usuario** vuelva a entrar en ese celular;
  - **otro usuario no la ve ni la envía**.
- **Si la cuenta queda desactivada:** sus pendientes quedan bloqueados. El admin puede pedir que se exporten a un archivo
  para revisarlos manualmente (opción en la pantalla Pendientes, con PIN).

## 8. Cierre inesperado de la app
- **Al guardar:** se escriben el registro y su fila de cola **en una sola transacción de SQLite** antes de decir "Guardado
  en el celular". Si la app muere antes, no aparece como guardado.
- **Al abrir:**
  - todo lo que estaba en **"Enviando"** vuelve a **"Pendiente"** y se reenvía;
  - es seguro por el `id_operacion`: si ya había llegado, la base devuelve "ya procesada".
- **Envío en segundo plano:** con `expo-background-fetch`, Android intenta sincronizar periódicamente aunque la app no esté
  abierta. El sistema decide cuándo; si no lo hace, se sincroniza al abrir.

## 9. Pruebas obligatorias (resumen; detalle en el documento 06 §3)
- Modo avión: 3 bajas → reconectar → 3 filas exactas.
- 5 reenvíos forzados → 1 fila.
- Cerrar el lote con pendientes → "Requiere revisión", sin pérdida.
- Matar la app durante el envío → se recupera sin duplicar.
- Cerrar sesión con pendientes → otro usuario no los ve; el dueño los envía al volver.
- 200 operaciones en cola → todas, en orden, sin duplicados.

---

## 10. Usuario desactivado mientras su celular está sin conexión (revisión 3: limitaciones reales)

**La limitación de fondo:**
- un celular **sin conexión no puede enterarse** de que la cuenta fue desactivada;
- la desactivación es efectiva **en la base** al instante, pero **en el celular** solo se aplica cuando vuelve a
  conectarse;
- esto no se puede evitar sin conexión, y se documenta como **riesgo aceptado (R-20)**.

| Momento | Qué puede hacer la persona | Qué protege |
|---|---|---|
| **Desactivada y todavía sin conexión** | Ver la **copia local** (sin dinero si es operario) y **registrar en la cola** como si nada | La cola **no puede llegar a la base**: al conectarse, toda operación se rechaza (`exigir_usuario_activo`). **Nada de lo que registre después de ser desactivada se guarda en la base** |
| Si además venció su sesión (8 h) sin conexión | Con D16 aprobada: seguir registrando con su PIN o huella. Sin D16: nada | El PIN o la huella son del celular; no dan acceso a la base |
| **Al reconectar** | Nada: la app recibe el rechazo, **cierra la sesión** y muestra "Tu cuenta fue desactivada" | Ver la tabla siguiente |

**Qué pasa con la información del celular al detectarse la desactivación:**
| Dato | Acción automática |
|---|---|
| Caché de lectura (lotes, registros, curva) | **Se borra** de inmediato |
| Token de push | Se desactiva (además, el admin ya lo desactivó en la base) |
| Sesión (SecureStore) | Se borra |
| **Cola de pendientes** | **No se envía** (la base la rechazaría). Queda **cifrada y bloqueada** 30 días, para que el **admin** decida en la pantalla Pendientes, con su propia cuenta y desde ese celular: **exportarla** a un archivo para revisarla, o **descartarla**. Pasados 30 días sin decisión, se borra sola. **Nunca se envía con la identidad de otro usuario** |

**Protección mientras está desconectada:**
- SQLite cifrado (SQLCipher) con la clave en el Android Keystore: quien copie los archivos de la app no puede leerlos.
- Bloqueo de la app con PIN o huella: **lo recomiendo** para cualquier celular compartido. Sin él, quien tenga el celular
  desbloqueado ve la copia local. Es una decisión (D16 / CB-14).
- La caché del operario **nunca tiene dinero**.
- La caché del admin tiene dinero: por eso, si se aprueba el bloqueo, **para el admin sería obligatorio** (CB-14).
- **Límite de antigüedad de la copia local:** si la app lleva **más de 72 h** sin conectar, oculta la caché hasta
  reconectar. La cola sigue funcionando. Es propuesta (CB-14).

## 11. Cambio de cuenta y recuperación del dispositivo (añadido en la revisión 3)

**Cambio de cuenta en el mismo celular:**
- cada usuario tiene **su propia cola y su propia caché**, cifradas por separado;
- al entrar el usuario B, no ve nada de A;
- los pendientes de A esperan a que **A** vuelva a entrar (12 §7).

**Celular perdido, robado o dañado:**
| Acción | Quién | Efecto |
|---|---|---|
| Desactivar la cuenta o **cerrar sus sesiones** (Edge Function `admin-usuarios`, "cerrar sesiones") | Admin | El celular perdido ya no puede escribir; sus tokens de push se desactivan |
| Cambiar la contraseña del usuario y reactivarlo | Admin | El usuario entra desde **otro celular** con datos frescos |
| Pendientes del celular perdido | — | **Se pierden** si nunca se enviaron. No hay forma de recuperarlos sin el aparato. Por eso la app sincroniza en cuanto hay señal y avisa si hay pendientes con más de 24 h |
| Celular recuperado | Usuario y admin | Al conectarse, si la cuenta sigue activa, la cola se envía normalmente (idempotente). Si se desactivó, aplica el §10 |

**Borrado remoto:** **no existe** sin un sistema de gestión de dispositivos (MDM), que queda fuera de alcance. La protección
es el cifrado, el bloqueo y que la base rechace todo lo que venga de una cuenta desactivada.

**Cambio de celular planificado:**
- enviar los pendientes ("Al día") en el celular viejo;
- cerrar sesión;
- entrar en el nuevo.
- No hay nada que migrar: los datos viven en la base.
