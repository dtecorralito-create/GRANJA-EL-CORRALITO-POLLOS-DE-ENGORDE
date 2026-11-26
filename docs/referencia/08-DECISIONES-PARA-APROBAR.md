# 08 — Decisiones que requieren tu aprobación

> **AVISO (2026-11-25):** el plan de trabajo vigente es **`PLAN-MVP.md`** (versión simplificada: una app web PWA, Supabase, TypeScript, sin offline ni push). Este documento queda como **referencia** de reglas, KPIs y pantallas; no hay que cumplirlo completo.

**Paquete `granja-erp` · Revisión 4 · 2026-11-25** · Enfoque: **proyecto nuevo desde cero** (documento 16) · Estado: **propuesta para aprobación** · Referencia de reglas: `granja-pollos-web` `main` = `0765e96`.

(se agregan D19 y CB-11 a CB-14). **Ninguna está aprobada.**
- **Recomendación:** lo que Claude sugiere; tú decides.
- **Antes de:** el momento a partir del cual la decisión bloquea el avance.

Marca cada una con ✅ (apruebo la recomendación), 🔁 (elijo la alternativa) o ❓ (necesito más información).

## Decisiones de arquitectura y operación (D1–D21)

| # | Qué significa | Impacto | Recomendación | Si eliges la alternativa | Antes de | Tu decisión |
|---|---|---|---|---|---|---|
| **D1** | **(Redefinida, 16)** ¿Se cargan los **datos históricos** del sistema actual en el sistema nuevo al arrancar? Es una **carga única**, no una migración del sistema | Medio: define si el sistema nuevo empieza vacío o con la historia | **No por defecto:** el sistema nuevo empieza con los lotes nuevos (D20) y la historia queda consultable en Streamlit. Si después la necesitas dentro del sistema nuevo, se hace la carga única (05 §5) | Sí: hace falta un volcado de producción, la transformación y la validación (05 §5, §7 y §8), D18, y el usuario "Histórico". Más trabajo y riesgo de diferencias | Fase 6.1 (antes del piloto) | ⬜ |
| **D2** | **(Redefinida, 16)** Dónde se desarrolla y se prueba | Medio | **Proyecto Supabase nuevo `granja-erp-dev`** (limpio, sin tocar el sistema actual) | Usar `granja-pruebas`: mezclaría el proyecto nuevo con las pruebas del sistema actual. No recomendado | Programar | ⬜ |
| **D3** | Dónde se calculan los KPIs | Alto | **En la base (SQL)**: una sola fórmula para la web, Android, los reportes y la foto del cierre | En TypeScript compartido: más fácil de programar, pero la foto del cierre y los reportes dependerían de la app; riesgo de diferencias | Fase 4.8 (conviene decidir antes de programar) | ⬜ |
| **D4** | Qué se puede hacer sin internet en Android | Alto en Android | **Solo los registros del galpón** (diario, bajas, pesos, entregas de alimento, sanidad; solo crear) (12 §1) | Todo offline: conflictos de dinero y de stock, mucho más complejo y riesgoso | Fase 3.2 | ⬜ |
| **D5** | Repositorio | Medio | **Monorepo nuevo `granja-erp`**; el actual queda intacto como referencia | Dentro del actual: mezcla Python y TypeScript; más difícil de limpiar | Programar | ⬜ |
| **D6** | Push en Android | Medio | **Crear un proyecto de Firebase** (gratis), necesario para FCM | Sin Firebase: no hay push con la app cerrada (solo la campana) | Fase 3.2 | ⬜ |
| **D7** | Push en el navegador (web) | Bajo | **Más adelante**; la web usa la campana | Ahora: más trabajo (service worker, permisos del navegador) | Fase 4.11 | ⬜ |
| **D8** | Cómo se instala la APK | Bajo | **Enlace de EAS** primero; la Play Store después | Play Store desde el inicio: cuenta de pago único, ficha y política de privacidad, revisión de Google | Fase 7.2 | ⬜ |
| **D9** | Crear la tabla `clientes` | Medio (**cambia el modelo**) | **Sí**, migrando los nombres actuales: permitiría el autocompletar (**propuesto**: hoy no existe) y deudas por cliente más precisas | Mantener el texto libre de hoy: = igual que ahora, sin riesgo | Fase 4.5 | ⬜ |
| **D10** | Dirección web | Bajo | **Subdominio de Vercel** para empezar | Dominio propio: costo anual y configuración DNS | Fase 7.2 | ⬜ |
| **D11** | Fotos (facturas, aves) | Medio | **No** en la primera versión (hoy no existe) | Sí: permiso de cámara, almacenamiento y costo de Storage | Fase 4.x (si se aprueba, se agrega a la matriz) | ⬜ |
| **D12** | Plan de Supabase de la producción **nueva** (`granja-erp-prod`) | Medio | **Evaluar el plan Pro** antes del piloto (respaldos diarios y PITR, más conexiones) | Plan gratis: menos respaldos (hay que confiar más en las capas B y C del 05 §6) | Fase 6.1 | ⬜ |
| **D13** | Quién aplica las migraciones en prod | Medio | **Alexis**, con la Supabase CLI guiada (o el SQL Editor), siempre tras pasar por dev | CI automático con aprobación: más rápido, pero requiere dar al CI acceso a prod | Fase 6.1 | ⬜ |
| **D14** | Qué hacer con `proyectos/granja-pollos-apk/` | Bajo | **Archivar** (ya está marcado como histórico) | Borrar: se pierde el rastro de cómo se llegó aquí | Cuando quieras (**no bloquea** ninguna fase) | ⬜ |
| **D15** | Modo demostración (datos de ejemplo sin base) | Bajo | **Conservarlo** solo en dev y en las compilaciones de prueba (útil para capacitar) | Quitarlo: se pierde la función ADM-07 (requiere tu autorización por ser una función actual) | Fase 3.1 | ⬜ |
| **D16** | Sesión en Android | Medio | **8 h absolutas, igual que hoy.** Si vence **sin internet**, se permite seguir registrando en el galpón desbloqueando con huella o PIN, y se envía al volver a entrar **el mismo usuario** | 7 días con bloqueo por huella o PIN: más cómodo; **cambia** el comportamiento actual | Fase 2.1 | ⬜ |
| **D17** | "Olvidé mi contraseña" por correo | Bajo | **No por ahora** (igual que hoy: la restablece el admin) | Sí: configurar el envío de correos (SMTP) y la plantilla | Fase 2.1 | ⬜ |
| **D18** | Dónde se guardan los respaldos semanales cifrados | Medio | Almacenamiento **privado fuera de Supabase** (tu Google Drive o un bucket aparte), con cifrado | En los artefactos de GitHub: más simple; datos de producción en GitHub (aunque estén cifrados) | Fase 6.1 (respaldos de la producción nueva; y antes del volcado del sistema actual si D1 = sí) | ⬜ |
| **D19** | Qué hacer con las 4 pantallas **heredadas que hoy no se pueden abrir** (`bajas.py`, `gastos.py`, `sanidad.py`, `ventas.py`; nadie las importa) | Bajo: todas sus funciones ya existen en pantallas activas (03 §PAG, filas 31–34) | **No rehacerlas como pantallas aparte**; sus capacidades quedan cubiertas por Mortalidad, Gastos del lote, Tratamientos y Ventas del lote | Rehacerlas: más trabajo y pantallas duplicadas. **Mientras no decidas, quedan como "pendiente", no eliminadas** | Fase 4.2 | ⬜ |
| **D20** | **(Nueva, 16)** Cómo se arranca: **por lote** (los lotes nuevos van al sistema nuevo y los lotes en curso terminan en Streamlit) o todo de golpe en una fecha | Alto: evita registrar dos veces el mismo lote | **Por lote** | De golpe en una fecha: exige cargar el historial (D1 = sí) o cerrar todos los lotes antes; más riesgo | Fase 6.2 | ⬜ |
| **D21** | **(Nueva, 16)** **Saldos iniciales** de dinero en el sistema nuevo (caja / Kárdex y capital al día del arranque), si no se carga el historial | Medio: sin ellos, el Kárdex y el capital empiezan en cero | **Registrar un saldo inicial** (movimiento de capital "Saldo inicial" con la fecha del arranque) | Empezar en cero: el saldo no reflejaría la realidad hasta que se acumulen movimientos | Fase 6.1 | ⬜ |

## Cambios de comportamiento (CB-1 – CB-10)
Todos **cambian algo** respecto a hoy, aunque sea de forma invisible. **Ninguno está aprobado.**

| # | Qué significa | Impacto para el usuario | Recomendación | Si no se aprueba | Antes de | Tu decisión |
|---|---|---|---|---|---|---|
| **CB-1** | Cada operación lleva un código único (`id_operacion`) para no duplicarla al reintentar | Invisible; evita duplicados | **Aprobar** (resuelve un riesgo pendiente de la auditoría y es indispensable para el modo offline) | No puede haber modo offline seguro | Fase 1.2 | ⬜ |
| **CB-2** | La base valida el stock de alimento con bloqueo (dos entregas simultáneas no pasan del stock) | Invisible; quizá un rechazo más en un caso raro | **Aprobar** | Se mantiene el riesgo actual (bajo) | Fase 4.3 | ⬜ |
| **CB-3** | **(Reformulado, 16)** En la base nueva **no hay escritura directa en las tablas desde la primera migración**: todo pasa por RPC. Hoy, en el sistema actual, el usuario con su token puede escribir directo en algunas tablas (bajo RLS) | Invisible para el usuario; más seguro y más fácil de probar | **Aprobar** | Habría que mantener RLS de escritura tabla por tabla, con más superficie de error | Fase 1.2 | ⬜ |
| **CB-4** | Tabla `clientes` (= D9) | autocompletar (**propuesto**: hoy no existe) y mejores deudas | Ver D9 | Ver D9 | Fase 4.5 | ⬜ |
| **CB-5** | Notificaciones push | Avisos con la app cerrada | **Aprobar** (lo pediste) | Solo la campana | Fase 3.2 | ⬜ |
| **CB-6** | Cola offline en Android | Registrar sin señal | **Aprobar** (lo pediste), con el alcance de D4 | Android solo funciona con conexión | Fase 3.2 | ⬜ |
| **CB-7** | La cookie de la sesión web pasa a httpOnly (JavaScript ya no puede leerla) | Invisible; más seguro | **Aprobar** (corrige un riesgo documentado) | Se mantiene el riesgo actual | Fase 2.1 | ⬜ |
| **CB-8** | Contraseña mínima de 10 caracteres (hoy 8) | Hay que crear contraseñas más largas | **No aprobar por ahora** (= igual que hoy); opcional | — | Fase 2.1 | ⬜ |
| **CB-9** | Recuperar la contraseña por correo (= D17) | El usuario recupera su acceso sin el admin | Ver D17 | Ver D17 | Fase 2.1 | ⬜ |
| **CB-10** | **Desempate del recálculo del costo de alimento** cuando hay varios movimientos del mismo tipo y el mismo día. Hoy el orden dentro del día **no está garantizado** (depende del orden en que la base devuelve las filas; suele ser el orden de creación) | Puede cambiar centavos del costo de alimento en esos días; **no** cambia nada si no hay movimientos del mismo día | **Aprobar** el orden explícito *fecha → hora de creación (`created_at`) → id*, que es lo más parecido a lo que ocurre hoy. **Antes:** la consulta 05 §2 mide cuántos casos hay en producción y la diferencia que produciría | Sin orden explícito, el costo podría variar entre la web, Android y la base vieja: **no recomendado** | **Fase 4.3** | ⬜ |
| **CB-11** | Tabla `auditoria` inmutable + `updated_by` / `updated_at` (hoy solo existen `created_by` / `created_at`) | Invisible; el admin puede ver quién hizo qué y cuándo | **Aprobar** (lo pediste en "auditoría y trazabilidad") | Sin historial de cambios ni de rechazos (como hoy) | Fase 1.2 | ⬜ |
| **CB-12** | Tabla `config_app` (versión mínima y modo mantenimiento) | Una app vieja no puede escribir; se puede poner la app en mantenimiento al restaurar | **Aprobar** | Una app desactualizada podría escribir con reglas viejas | Fase 3.2 | ⬜ |
| **CB-13** | Guardar los avisos en la tabla `notificaciones` (campana con leídos y no leídos). Hoy los avisos se **calculan en el momento** y no se guardan | Marcar leídos; ver el historial de avisos | **Aprobar** (base del push y de la campana sincronizada) | La campana sigue calculándose en vivo, como hoy; el push necesitaría otra fuente | Fase 4.11 | ⬜ |
| **CB-14** | Protección del celular: bloqueo con PIN o huella (**obligatorio para el admin**, opcional para el operario) y ocultar la copia local tras 72 h sin conectar | Un paso más al abrir la app | **Aprobar** | Quien tenga el celular desbloqueado puede ver la copia local (con dinero, si es del admin) | Fase 3.2 | ⬜ |

## Cómo responder
Puedes contestar, por ejemplo: "Apruebo D1–D6, D8, D10, D12–D15, D17–D21 y CB-1, CB-2, CB-5, CB-6, CB-7 y CB-10 a
CB-14; D9 no; D16 la alternativa; CB-8 no".

Claude registrará tu respuesta en `docs/DECISIONES.md` (cuando exista el repositorio) y en la bóveda.
