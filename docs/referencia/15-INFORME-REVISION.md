# 15 — Informe ejecutivo de la revisión complementaria

> **AVISO (2026-11-25):** el plan de trabajo vigente es **`PLAN-MVP.md`** (versión simplificada: una app web PWA, Supabase, TypeScript, sin offline ni push). Este documento queda como **referencia** de reglas, KPIs y pantallas; no hay que cumplirlo completo.

**Paquete `granja-erp` · Revisión 4 · 2026-11-25** · Enfoque: **proyecto nuevo desde cero** (documento 16) · Estado: **propuesta para aprobación** · Referencia de reglas: `granja-pollos-web` `main` = `0765e96`.

Alcance: **solo análisis y documentación.**
- No se programó, no se crearon archivos de código, no se ejecutaron migraciones, no se tocó Supabase, no se cambiaron
  ramas y no se tocó producción.
- Las únicas lecturas fueron del código del repositorio actual (`origin/main` = `0765e96`), en modo lectura.

## 1. Qué está correctamente definido
- **Arquitectura:**
  - Web (Next.js/Vercel) + Android (Expo) + Supabase como backend único;
  - las reglas en la base y la clave de servicio solo en las Edge Functions;
  - escritura solo por RPC.
- **Estrategia por módulos:** cada módulo se cierra solo cuando funciona en las dos plataformas.
- **Golden master:** la equivalencia exacta con la app actual es el criterio de aceptación.
- **Reglas de integridad heredadas de la auditoría** (A2–A8, R1–R4, F2, v10), incorporadas desde el diseño.
- **Plan de pruebas** con los casos que ya demostraron fallos reales.

## 2. Qué estaba incompleto o mal
| Tema | Problema encontrado |
|---|---|
| Matriz de equivalencia | Faltaban la merma detallada, "aves vivas en una fecha", la tarjeta del lote (`estado_lote`), los días de engorde, recordar el lote elegido, el modo demostración, ver dinero según el rol, cerrar sesión, el cambio voluntario y el restablecimiento de la contraseña, la duración de la sesión, la **edición** en Registros y el mapeo de las **34 pantallas** |
| Recuento de validaciones | Decía 85 `assert_`; son **82 `assert_` + 54 `raise ErrorNegocio`** |
| Permisos | Decía que el operario no toca pagos; **sí crea el pago automático** de su venta nueva en efectivo o transferencia y borra los pagos de su venta al borrarla |
| Contraseñas | La propuesta anterior decía mínimo 10 y "recuperación"; **hoy es mínimo 8 y no existe "olvidé mi contraseña"** (la restablece el admin) |
| Sesión | No estaba definido cómo conservar las **8 h absolutas**, ni qué pasa si vencen sin internet |
| Desempate del costo de alimento | **Hallazgo:** hoy el orden dentro del mismo día **no está garantizado** (la lista llega sin `ORDER BY`; `_row` no se asigna). No es solo un riesgo de la migración: es un comportamiento actual indefinido |
| Retiro de Streamlit | Contradicción ("Fase 9" frente a la Etapa 6.3) y un mecanismo imposible ("rol de lectura" con la clave de servicio) |
| "Streamlit contra dev" | Ambiguo; no decía cómo se verifica |
| Respaldos | Tres versiones distintas entre los documentos; el Excel aparecía como respaldo de recuperación |
| Historial de migraciones | No existía: v2–v10 se aplicaron a mano y **no hay registro automático** de qué tiene cada base |
| Datos de producción en pruebas | No había anonimización |
| Offline, notificaciones, seguridad | Definidos solo a alto nivel |
| Inventario de la base | No existía |
| Especificación | Estaba en la carpeta del plan anterior (APK) y mezclaba reglas propuestas con las actuales |

## 3. Qué se corrigió o agregó
| Documento | Cambio |
|---|---|
| 00 | Especificación vigente, copiada a `granja-erp/`, con el aviso de correcciones; la anterior queda marcada HISTÓRICO |
| 01 | §5 nuevo: comunicación, qué se comparte, capacidades iguales con conexión, única fuente de verdad, cómo no duplicar lógica, actualizaciones sin afectar datos (expand → contract, versión mínima). Se corrigieron la "Fase 9", los respaldos y el recuento de validaciones; D1 y D2 quedan marcadas como propuesta |
| 02 | El golden master se genera en una rama aprobada; se define cómo se verifica Streamlit en dev; el corte se remite a los criterios del 05 §10 |
| 03 | **153 funcionalidades** (antes 142) y la sección de validación del barrido. Pantallas: ver los recuentos oficiales al final |
| 04 | Pagos automáticos del operario corregidos, con la validación contra el código |
| 05 | §6 respaldo único (3 capas), §7 anonimización, §8 validación de integridad, §9 historial de migraciones y control de deriva, §10 criterios y mecanismo para retirar las escrituras de Streamlit |
| 06 | Casos nuevos: sesión, cookie, dinero en HTTP, migración, deriva, anonimización, restauración, paridad de pantallas, 136 mensajes y versión mínima |
| 07 | R-05 actualizado con el hallazgo; D15–D18, CB-7–CB-10 y R-15–R-19 nuevos |
| 08 | **Nuevo:** las 18 decisiones y los 10 cambios explicados (qué significan, impacto, recomendación, consecuencias, antes de qué fase) |
| 09 | **Nuevo:** requisitos clasificados en [P], [M], [PR] y [PUB] |
| 10 | **Nuevo:** diagrama general y diagrama de sincronización, con la tabla de errores |
| 11 | **Nuevo:** seguridad y usuarios en detalle (actual frente a propuesto) |
| 12 | **Nuevo:** sin conexión en Android (qué, dónde, cifrado, duplicados, conflictos, lote cerrado, cambio de cuenta, cierre inesperado) |
| 13 | **Nuevo:** notificaciones por rol y evento, casos especiales y cómo se evitan los duplicados |
| 14 | **Nuevo:** inventario de la base generado desde los SQL (19 tablas, 26 políticas, 13 funciones, triggers, vistas, índices) |

## 4. Decisiones pendientes (documento 08)
- **Bloquean el inicio de la programación** (revisión 3): **D2 y D5**. D1 pasa a la Etapa 6; D3 a la Fase 4.8; CB-1 a la Fase 1.2 (ver 09).
- **Las demás bloquean más adelante:**
  - **D4, D6, D15, D16 y D17** → Fases 2–3;
  - **CB-10** → Fase 4.3 (con la medición previa);
  - **D9/CB-4** → Fase 4.5;
  - **D12, D13 y D18** → Etapa 6;
  - **D8 y D10** → publicación.
- **Ninguna está aprobada.**

## 5. Riesgos que siguen abiertos (los más importantes)
1. **R-02:** KPIs distintos entre Python y SQL (probabilidad alta). Control: golden master con casos borde.
2. **R-05 / CB-10:** el orden del costo de alimento en el mismo día, que hoy está indefinido. Hay que decidirlo con datos
   reales.
3. **R-16:** deriva entre dev y prod. Control: migraciones por la CLI desde la `0001` + alerta (05 §9; revisión 4).
4. **R-11 y R-12:** el doble esfuerzo (web + Android) y que Codex entregue fases a medias. Control: fases pequeñas y
   revisión con la matriz.
5. **R-15:** datos personales de producción en pruebas. Control: anonimización obligatoria.
6. **R-17:** una sesión vencida sin internet en el galpón. Control: D16.
7. **R-18:** funciones nuevas en Streamlit durante la transición. Control: congelarlas (P-09).

## 6. ¿Está lista la documentación para autorizar la programación?
**Casi.** La documentación ya cubre todo lo que pediste y no tiene contradicciones conocidas entre los documentos. **Pero
todavía no se puede empezar a programar**, porque faltan los requisitos **[P]** del documento 09:
1. Tu revisión y aprobación del paquete (P-01).
2. Tus decisiones **D2 y D5** (P-02; revisión 3).
3. Tu validación de las matrices 03 y 04: que no falte nada de lo que usas, revisando con la app abierta (P-03, P-04).
4. Cuentas (GitHub, Vercel, Expo), el respaldo actual de producción, la autorización de la rama `golden-master` y congelar
   Streamlit (P-05 a P-09).

**Limitaciones de esta revisión:**
- El inventario de la base (14) se generó **desde los archivos SQL**, no desde la base real. Se contrastará con producción
  en solo lectura en la Fase 1.2 / 6.1.
- Los umbrales exactos de los 8 avisos se tomarán del código al construir el golden master; aquí se describen por su
  intención.

---

# Revisión 3 — Inconsistencias, correcciones y decisiones

Alcance: solo documentación. **Sin código, sin repositorio nuevo, sin cambios de rama, sin migraciones y sin tocar
Supabase ni producción.** Lecturas: el código de `granja-pollos-web` (`origin/main`) y el estado de GitHub (`git fetch` y
`ls-remote`, solo lectura).

## Tabla de inconsistencias y correcciones
| # | Inconsistencia encontrada | Corrección | Documentos |
|---|---|---|---|
| 1 | **Identificadores:** el 00 decía `id uuid (v7)` en todas las tablas y un `codigo` legible; el 01 decía conservar los ids de texto y el formato R3 | **Estructura única:** se conservan las claves de texto actuales y sus valores históricos; las filas nuevas usan el mismo formato (R3 y `generar_id_lote`); **no se agrega ningún `id uuid`** ni cambia ninguna clave primaria; los usuarios siguen con el UUID de Auth; `id_operacion` no es un id de fila, es idempotencia y está **propuesto** (CB-1) | 00 §4.2, 14 §B |
| 2 | **Pantallas:** se dijo "34 pantallas" y el informe mostraba 32 | **Hay 34 archivos en `paginas/`** (35 menos `__init__.py`): **29 accesibles** (19 desde el menú y 10 como pestañas), **4 heredadas que hoy no se pueden abrir** (`bajas`, `gastos`, `sanidad`, `ventas`; nadie las importa) y **1 auxiliar** (`_informe_html`). Más 3 pantallas en `app.py`. El "32" eran filas agrupadas + 2 nuevas. Nueva tabla, uno por uno, con su destino en la web y en Android. Las 4 heredadas: **decisión D19** (no se eliminan sin ti) | 03 §PAG, 06, 07, 08 |
| 3 | **Inventario de la base:** se anunciaban 12 índices | El archivo **sí lista los 12** (11 + 1 único de facturas). Pero el script **no veía las políticas creadas en bucles** ni el trigger sobre `auth.users`: decía 26 políticas y 4 triggers. **Real: 51 políticas** (25 en bucles) y **22 triggers**. Ahora se separan **Parte A (actual)** y **Parte B (propuesto)**: 6 tablas nuevas, 3 columnas nuevas, RPC y revocaciones, cada una con su decisión | 14, 07 (R-23) |
| 4 | **El 00 presentaba como decididas cosas pendientes:** `uuid`, `id_operacion`, la tabla `clientes`, `auditoria`, `operaciones`, la tabla **`categorias_gasto` (no existe: las categorías van en el parámetro `CATEGORIAS_GASTO_EXTRA`)**, 10 tipos de aviso (hoy son 8) y una matriz de permisos sin el pago automático del operario | §4 reescrita (actual frente a propuesto, con su decisión), §2 remite a la 04, §15 con los 8 avisos actuales y los nuevos marcados como propuesta, auditoría y offline marcados como propuestas | 00, 03 (FIN-04, ADM-04, ADM-05, DIA-12, AVI-04, VEN-14) |
| 5 | **Offline:** no se documentaba qué pasa si se desactiva a un usuario que está sin conexión | §10 nuevo: **limitación real** (el celular no se entera hasta conectarse; puede ver la copia local y seguir anotando en la cola, pero **nada llega a la base**). Al reconectar: se borran la caché, la sesión y el push; la cola queda bloqueada 30 días para el admin. §11 nuevo: cambio de cuenta, celular perdido o robado (los pendientes no enviados se pierden; no hay borrado remoto sin MDM) y cambio de celular | 12, 07 (R-20, R-21), 08 (CB-14) |
| 6 | **Notificaciones:** faltaban la recuperación de `enviando`, los reintentos, la expiración y la diferencia entre "aceptada" y "recibida" | §7 nuevo: 8 estados; recuperación de `enviando` a los 5 min sin duplicar (verifica `ticket_id`); 3 reintentos (1, 5 y 30 min) solo en errores temporales; expiración (diarios: fin del día; en el momento: 24 h); **"aceptada por el servicio" y "entregada a FCM" no garantizan que el celular la mostró**; la campana es la fuente | 13, 07 (R-22) |
| 7 | **Versión del código** | **Verificado:** `origin/main` = `0765e96`; **no hay commits posteriores** en ninguna rama remota, ni cambios locales sin subir. No se cambió de rama. No afecta a la especificación ni a la matriz | 09 (P-10 ✅) |
| 8 | **Requisitos mal ubicados** (el respaldo de producción y D1 como requisitos para programar) | Se reubicaron: el respaldo y D1 → **[PR]**; D3 → antes de la 4.8; CB-1 → antes de la 1.2; Vercel y Expo → antes de la 2.1; el golden con datos reales → [PR]. **Para programar (Fase 1.1) solo hacen falta D2 y D5**, más la aprobación y la validación de las matrices | 09, 08, 07, 15 |
| 9 | Consistencia general: tablas propuestas citadas sin su decisión en 01, 02, 11, 12 y 13; "Fase 1.1" en el título de decisiones del 07; numeración P-10 / P-09 | Cada mención lleva ahora su decisión (CB-1, CB-5, CB-11, CB-12, CB-13 y D9); los documentos 10, 12 y 13 llevan un aviso de "propuesta"; las referencias están alineadas | 01, 02, 07, 10, 11, 12, 13 |

## Decisiones que todavía necesitan tu aprobación (ninguna aprobada)
- **D1–D19** y **CB-1–CB-14**: 19 decisiones y 14 cambios de comportamiento, en el documento **08**.
- **Nuevas en esta revisión:**
  - **D19:** pantallas heredadas;
  - **CB-11:** auditoría;
  - **CB-12:** versión mínima;
  - **CB-13:** avisos guardados;
  - **CB-14:** protección del celular.
- **Mínimo para empezar a programar** (09 [P]):
  - **D2** y **D5**;
  - tu aprobación del paquete;
  - tu validación de las matrices 03 y 04.

## ¿Está lista la documentación?
- **Sin contradicciones conocidas** entre los documentos 00–15, tras este barrido.
- **Para autorizar la programación** faltan tus decisiones y validaciones del 09 [P].
- **Sigue pendiente**, como ya estaba previsto: comparar el inventario con la base real, en solo lectura: en dev en la Fase
  1.2 (M-02) y en producción antes de conectarla (PR-04).

---

# Revisión 3 — Cierre (ajustes finales)

## Recuentos oficiales (los mismos en todos los documentos)
| Concepto | Número | Dónde |
|---|---|---|
| Funcionalidades en la matriz de equivalencia | **153** | 03 (AUTH 14 · LOTE 14 · DIA 12 · ALI 13 · SAN 6 · VEN 18 · FIN 9 · KPI 28 · CIE 10 · REP 5 · AVI 5 · MSJ 3 · ADM 8 · FMT 6 · GUI 2) |
| Archivos de páginas (`paginas/*.py` sin `__init__.py`) | **34** | 03 §PAG: 29 accesibles + 4 heredadas no accesibles (D19) + 1 auxiliar |
| Pantallas propias de `app.py` | **3** | Iniciar sesión, cambiar contraseña, cuenta inválida o desactivada |
| Pantallas nuevas propuestas | **2** | Pendientes de sincronizar (CB-6) y Auditoría (CB-11) |
| **Total de entradas de pantallas** | **39** | 34 + 3 + 2 |
| Mensajes de validación del código | **136** | 82 `assert_` + 54 `raise ErrorNegocio` |
| Tablas actuales / políticas RLS / triggers / índices | **19 / 51 / 22 / 12** | 14, Parte A |
| Tablas nuevas propuestas | **6** | 14, Parte B (cada una con su decisión) |
| Decisiones pendientes | **19 (D1–D19) + 14 (CB-1–CB-14)** | 08 (ninguna aprobada) |

## Ajustes de este cierre
| # | Pedido | Qué se hizo |
|---|---|---|
| 1 | Versiones unificadas | Los 16 documentos llevan el **mismo sello**: "Paquete `granja-erp` · Revisión 3 (cierre) · 2026-11-25 · propuesta para aprobación · fuente `0765e96`". Se quitaron las cabeceras "Revisión 2" y "Versión 1.3". Las secciones agregadas antes dicen "añadido en la revisión N", como historia, no como versión vigente |
| 2 | Recuentos del 15 | Tabla de recuentos oficiales (arriba); la fila del 03 ya no mezcla cifras |
| 3 | Notificaciones | 13 §4 y §7: **escenario documentado** en el que Expo acepta el envío y la Edge Function se cae antes de guardar el `ticket_id`. **Se reconoce que en ese caso no se puede garantizar la ausencia de duplicados** (entrega "al menos una vez"). Mitigación: `tag` + `collapse_key` (Android reemplaza en la bandeja), la app ignora ids ya mostrados, la campana nunca duplica y el ticket se guarda de inmediato. Riesgo nuevo **R-24** (bajo). Prueba ajustada: se acepta el doble envío y se verifica una sola notificación visible |
| 4 | `ventas_v2.clientes` | **Es una función de Python, no una tabla** (`logica/ventas_v2.py:247`): arma una lista desde `ventas.cliente`, con el último teléfono y lugar. **Hallazgo:** hoy **ninguna pantalla ni prueba la usa**, y **no hay autocompletar**: el cliente es texto libre (por defecto "Consumidor final"). Corregido en 00, 03 (VEN-14), 07, 08 y 14: el autocompletar y la tabla `clientes` son **propuestas (D9)**. **El modelo actual no incluye ninguna tabla inexistente** (también se había corregido `categorias_gasto`) |
| 5 | Revisión cruzada (08 ↔ 09 ↔ 02) | Las 33 decisiones se cruzaron automáticamente entre la fase del 08 y el requisito del 09. Correcciones: **D18** pasa a "antes del primer volcado de producción" (lo necesita la copia del PR-03, que va antes de la 4.3); **PR-01** se divide (D18 antes de la copia; D1, D12 y D13 antes de la Etapa 6); la **beta interna** pasa a la **Fase 6.2** (es la convivencia de 14 días que exige el corte), y la 7.2 queda como publicación definitiva; **CB-3** se autoriza en el nuevo **PR-10** (antes del corte, 6.3), no en "publicar"; **D14** marcada como "no bloquea"; la Fase 3.2 indica de qué decisiones depende cada pieza (CB-6, CB-1, D4, CB-12, CB-14) |

## ¿Está lista la documentación para tu aprobación?
**Sí.** Con estos ajustes, el paquete 00–15:
- no tiene contradicciones conocidas;
- usa los mismos recuentos en todos los documentos;
- separa lo actual de lo propuesto;
- relaciona cada decisión pendiente con la fase y el requisito que bloquea.

**Lo que sigue dependiendo de ti** (documento 09 [P]):
- aprobar el paquete;
- decidir **D2** y **D5**;
- validar las matrices 03 y 04 con la app abierta.

**Ninguna decisión está aprobada y no se inició ninguna programación.**

---

# Revisión 4 — Cambio de enfoque: proyecto nuevo desde cero

**Instrucción de Alexis:** no es una migración; es un proyecto nuevo, en otro ecosistema, construido con las
especificaciones ya definidas (reglas de negocio, KPIs y pantallas). Queda escrito en el **documento 16**, que manda sobre
cualquier frase anterior.

| Documento | Cambio |
|---|---|
| 16 (nuevo) | El enfoque definitivo: código nuevo, base nueva (`granja-erp-dev` / `granja-erp-prod`), usuarios nuevos, el sistema actual solo como referencia (no se toca), historial opcional (D1), arranque por lote (D20) y saldos iniciales (D21) |
| 01 | Qué se reutiliza: el esquema se **rediseña desde cero**, las reglas de v5–v10 se **reimplementan**, `aplicar_plan` no se reproduce; los ambientes son nuevos; la "convivencia" se reemplaza por el arranque por lote; las migraciones empiezan en `0001` |
| 02 | Ambientes nuevos; golden master desde una copia local de solo lectura (sin rama); Fase 1.2 = esquema nuevo; **Etapa 6 = arranque**: 6.1 preparar la producción nueva, 6.2 piloto con el primer lote nuevo, 6.3 uso pleno y fin del sistema actual |
| 05 | Reescrito como **plan de datos, respaldo y recuperación** del proyecto nuevo: consultas de solo lectura, base nueva, arranque, carga del historial **solo si D1 = sí**, respaldos, historial de migraciones desde la `0001` (sin línea base ni `repair`) y fin del sistema actual sin tocar sus permisos |
| 00 | El modelo actual es el **punto de partida** del diseño, no un esquema que se conserve; el criterio de aceptación de "migración" pasa a "datos" |
| 03 | "Fuente" = referencia de la regla; "Destino" = implementación nueva |
| 06 | La prueba de convivencia no aplica; las de datos son de la base nueva (y de la carga, si D1 = sí) |
| 07 | D1 y D2 redefinidas; R-07 no aplica; R-15 y R-16 ajustados; R-25 (dos sistemas durante la transición), R-26 (continuidad del dinero) y R-27 (reportes que mezclan lotes viejos y nuevos) nuevos |
| 08 | D1, D2, D12 y CB-3 redefinidos (CB-3: sin escritura directa **desde la primera migración**); **D20** (arranque por lote) y **D21** (saldos iniciales) nuevos; D18 en la Fase 6.1 |
| 09 | Reescrito: para programar hacen falta D2, D5, la aprobación, la validación de las matrices, el repositorio y `granja-erp-dev`, y autorizar el golden desde una copia local. CB-10 se mide con una consulta de solo lectura (sin copia). [PR] = arranque de la producción nueva |
| 14 | Parte A = sistema actual (referencia, no se modifica); Parte B = diseño del sistema nuevo |
| Todos | Sello único: "Revisión 4 · proyecto nuevo desde cero" |

**Lo que no cambia:**
- las 153 funcionalidades, las 39 entradas de pantallas y los permisos;
- las reglas de negocio, los KPIs, la seguridad, el modo offline y las notificaciones;
- la arquitectura (Next.js + Expo + Supabase) y las fases 1 a 5.

**Decisiones pendientes:** D1–D21 y CB-1–CB-14 (documento 08). **Ninguna está aprobada.**
