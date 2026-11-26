# 07 — Registro de riesgos y decisiones pendientes

> **AVISO (2026-11-25):** el plan de trabajo vigente es **`PLAN-MVP.md`** (versión simplificada: una app web PWA, Supabase, TypeScript, sin offline ni push). Este documento queda como **referencia** de reglas, KPIs y pantallas; no hay que cumplirlo completo.

**Paquete `granja-erp` · Revisión 4 · 2026-11-25** · Enfoque: **proyecto nuevo desde cero** (documento 16) · Estado: **propuesta para aprobación** · Referencia de reglas: `granja-pollos-web` `main` = `0765e96`.

El detalle de cada decisión y cambio (significado, impacto y consecuencias) está en el **documento 08**.

## 1. Decisiones que necesitan tu aprobación (en qué momento bloquea cada una: documentos 08 y 09)
| # | Decisión | Opciones | Recomendación |
|---|---|---|---|
| **D1** | **(Redefinida, 16)** ¿Cargar los datos históricos en el sistema nuevo? | No (empieza con los lotes nuevos) · Sí (carga única, 05 §5) | **No por defecto**; la historia queda en Streamlit |
| **D2** | Ambiente de desarrollo | Proyecto nuevo `granja-erp-dev` · `granja-pruebas` | **`granja-erp-dev`** (proyecto nuevo, 16) |
| **D3** | ¿Dónde se calculan los KPIs? | SQL (`kpis_lote`) · paquete TypeScript compartido | **SQL**: una sola fuente para la web, Android, los reportes y la foto del cierre |
| **D4** | ¿Qué funciona sin conexión en Android? | Solo el galpón (diario, bajas, pesos, entregas, sanidad) · todo | **Solo el galpón**; el dinero exige conexión |
| **D5** | Repositorio | Monorepo nuevo `granja-erp` · dentro de `granja-pollos-web` | **Monorepo nuevo**; el viejo queda intacto hasta el retiro |
| **D6** | Push en Android | Expo Notifications + FCM (requiere un proyecto de Firebase, gratis) | Aprobar la creación del proyecto de Firebase |
| **D7** | Push en la web (navegador) | Ahora · más adelante · nunca | **Más adelante**; la web tiene la campana |
| **D8** | Distribución de la APK | Enlace de EAS (interno) · Play Store | **Enlace** primero; la Play Store después (pago único de la cuenta) |
| **D9** | Tabla `clientes` | Nueva tabla · mantener el texto libre actual | **Nueva tabla, migrando los nombres existentes** (permitiría el autocompletar (**propuesto**: hoy no existe) y mejores deudas); **cambia el modelo**, así que necesita aprobación explícita |
| **D10** | Dominio de la web | Subdominio de Vercel · dominio propio | Subdominio para empezar |
| **D11** | Fotos (facturas o aves) | Sí · no | **No** en la primera versión (no existe hoy: sería una funcionalidad nueva) |
| **D12** | Plan de Supabase de producción | Gratis · Pro (respaldos diarios con PITR) | **Evaluar Pro** antes del piloto, por los respaldos |
| **D13** | ¿Quién aplica las migraciones en prod? | Alexis en el SQL Editor (como hoy) · CLI desde el CI con aprobación | **Alexis** (como hoy) hasta estabilizar |
| **D14** | Qué hacer con `proyectos/granja-pollos-apk/` (plan anterior) | Archivar · borrar | **Archivar** en la bóveda; queda reemplazado por `granja-erp` |

## 2. Cambios de comportamiento propuestos (cada uno exige aprobación; hoy **ninguno** está aprobado)
| # | Cambio | Motivo | Efecto en el usuario |
|---|---|---|---|
| CB-1 | Agregar `id_operacion` a todas las escrituras | Idempotencia (riesgo pendiente de la auditoría) | Ninguno visible; evita duplicados |
| CB-2 | El stock de alimento se valida **dentro de la base, con bloqueo** | Riesgo de entregas simultáneas | Ninguno; evita stock negativo |
| CB-3 | Escritura directa con token revocada (solo RPC), al final | Seguridad | Ninguno visible |
| CB-4 | Tabla `clientes` (D9) | Calidad de los datos | autocompletar (**propuesto**: hoy no existe) y deudas más precisas |
| CB-5 | Notificaciones push | Pedido de Alexis | Avisos con la app cerrada |
| CB-6 | Cola offline en Android | Pedido de Alexis | Registrar sin señal |

**Ninguna fórmula de KPI, regla de cierre ni permiso cambia.** Si durante el desarrollo aparece una diferencia, se registra
aquí como CB-n y se detiene la fase hasta que lo apruebes.

## 3. Riesgos
| # | Riesgo | Impacto | Probabilidad | Control |
|---|---|---|---|---|
| R-01 | Que se pierda una funcionalidad o cálculo al reescribir | Alto | Media | Matriz 03 (153 filas + 39 entradas de pantallas), golden master, barrido automático de `def` / `assert_` antes de la Fase 4 |
| R-02 | KPIs distintos entre Python y SQL (redondeos, división por cero, None frente a 0) | Alto | **Alta** | Golden master con casos borde; reglas `safe_div` y `round_` replicadas y probadas |
| R-03 | Que un permiso quede solo en el frontend | Alto | Media | Matriz 04 en pgTAP con 4 sujetos; escaneo: ninguna escritura fuera de RPC |
| R-04 | La clave de servicio expuesta en Vercel o en la APK | Crítico | Baja | Solo en las Edge Functions; el CI busca `service_role` en los bundles |
| R-05 | **Orden del recálculo de costo — hallazgo de la revisión 2:** Python ordena por fecha y, en el mismo día, por `_row`. **Hoy `_row` no se asigna al leer de Supabase**, así que el desempate es la posición en la lista devuelta, que **no tiene un `ORDER BY` definido** (en la práctica suele ser el orden de inserción, pero no está garantizado) | Medio | **Alta** | Decidir CB-10 (desempate explícito por `created_at` y luego el id); la consulta 05 §2 dice cuántos días tienen varios movimientos del mismo tipo; el golden usa casos con desempate |
| R-06 | Conflictos de sincronización offline (lote cerrado mientras tanto, stock agotado) | Medio | Media | Rechazo claro, estado "Requiere revisión", nunca se pierde; el dinero no va offline |
| R-07 | ~~Convivencia sobre la misma base~~ **No aplica** (proyecto nuevo, 16): no hay base compartida | — | — | Arranque por lote (D20) |
| R-08 | Datos heredados raros (fechas o números en texto, tipos antiguos) | Medio | Media | Inventario 05 §2; normalización aprobada caso por caso |
| R-09 | Push no entregado (Android ahorra batería, permiso denegado) | Bajo | Media | La campana en la app es la fuente; el push es un extra; guía para desactivar la optimización de batería |
| R-10 | Pérdida del keystore de Android | Alto | Baja | EAS gestiona la credencial + respaldo en el gestor de contraseñas |
| R-11 | Doble esfuerzo (web + Android) que alarga los plazos | Medio | Alta | `packages/dominio` compartido; la base hace el trabajo pesado; un módulo a la vez en las dos |
| R-12 | Codex entrega fases a medias (pasó en R4 y A8) | Medio | Alta | Encargos más pequeños; Claude revisa el diff y ejecuta las pruebas; no se acepta sin la matriz |
| R-13 | Rendimiento de los KPIs en SQL con muchos lotes | Medio | Baja | Índices; medición en la Fase 5.3; vista materializada si hiciera falta |
| R-14 | El plan gratuito de Supabase no alcanza (respaldos, conexiones) | Medio | Media | D12 |

## 4. Dependencias externas
| Dependencia | Para qué | Costo |
|---|---|---|
| Supabase (dev + prod) | Base, Auth, Edge Functions, Storage, pg_cron | Gratis / Pro (D12) |
| Vercel | Web | Gratis (Hobby) para empezar |
| Expo / EAS | Compilar la APK, actualizaciones | Gratis con límites |
| Firebase (FCM) | Push en Android | Gratis |
| GitHub | Repositorio + CI | Gratis |
| Sentry | Errores en producción | Gratis con límites |
| Google Play (opcional) | Publicar | Pago único |

---

## 5. Agregados de la revisión 2
### Decisiones nuevas (detalle en 08)
| # | Decisión | Recomendación |
|---|---|---|
| D15 | ¿Se conserva el modo demostración? | Sí, solo en dev y en las compilaciones de prueba |
| D16 | Sesión en Android: 8 h absolutas (igual que hoy) o 7 días con bloqueo por huella o PIN | 8 h (igual), con captura offline desbloqueada por PIN si vence sin conexión |
| D17 | ¿Recuperación de contraseña por correo? | No por ahora (igual que hoy: la restablece el admin) |
| D18 | ¿Dónde se guardan los volcados semanales cifrados? | Almacenamiento privado fuera de Supabase (Google Drive de Alexis o un bucket aparte) |

### Cambios de comportamiento nuevos (detalle en 08)
| # | Cambio |
|---|---|
| CB-7 | Cookie de sesión httpOnly (JavaScript ya no puede leerla) |
| CB-8 | Contraseña mínima de 10 (hoy 8) — opcional |
| CB-9 | Recuperación de contraseña por correo — opcional |
| CB-10 | Desempate explícito del recálculo de costo del mismo día |

### Riesgos nuevos
| # | Riesgo | Impacto | Probabilidad | Control |
|---|---|---|---|---|
| R-15 | Que datos personales de producción lleguen a pruebas o al CI | Alto | **Baja** (solo si D1 = sí) | Por defecto no se usan datos de producción; si D1 = sí, anonimización en un proyecto aislado (05 §7) |
| R-16 | Deriva entre dev y prod en las bases nuevas | Alto | Media | Todas las migraciones por la CLI desde la `0001`, con historial y alerta de deriva (05 §9) |
| R-17 | Sesión vencida sin conexión impide registrar en el galpón | Medio | Media | D16: captura local con PIN y envío al volver a entrar el mismo usuario |
| R-18 | Funciones o pantallas nuevas en Streamlit durante la transición que no queden en la matriz | Medio | Media | **Congelar las funcionalidades nuevas en Streamlit** desde el inicio (P-09) + barrido del CI |
| R-19 | El push no llega por la optimización de batería del fabricante | Bajo | Media | La campana es la fuente; guía para el usuario |

**Nota:** la sección 2 anterior decía "hoy ninguno está aprobado". Sigue siendo así para **CB-1 a CB-10**.

## 6. Agregados de la revisión 3
- **Decisiones nuevas:** D19 (pantallas heredadas) y CB-11 a CB-14 (auditoría, versión mínima, avisos guardados,
  protección del celular). El detalle está en el 08.

| # | Riesgo | Impacto | Probabilidad | Control |
|---|---|---|---|---|
| R-20 | **Usuario desactivado sin conexión:** su celular no se entera hasta reconectar y puede ver la copia local y seguir registrando en la cola | Medio | Baja | La base rechaza todo al reconectar; la caché se borra; la cola queda bloqueada para el admin (12 §10); cifrado + bloqueo (CB-14). **Riesgo aceptado**: no se puede evitar sin conexión |
| R-21 | Celular perdido con pendientes sin enviar | Medio | Baja | Sincronización inmediata con señal; aviso a las 24 h; los pendientes de un aparato perdido no se pueden recuperar (12 §11) |
| R-22 | Push que no llega o llega repetido | Bajo | Media | Ciclo de estados, recuperación de `enviando`, reintentos limitados, expiración y `collapse_key` (13 §7). La campana es la fuente |
| R-24 | Push duplicado cuando Expo acepta el envío y la Edge Function se cae antes de guardar el `ticket_id` (entrega "al menos una vez") | Bajo | Baja | `tag` + `collapse_key` en Android (se reemplaza en la bandeja), la app ignora ids ya mostrados, la campana no duplica, el ticket se guarda de inmediato. **No se puede eliminar del todo** (13 §7) |
| R-23 | Inventario de la base incompleto (le faltaban políticas creadas en bucles) | Alto si no se detecta | — | Corregido en la revisión 3 (51 políticas, 22 triggers) + comparación con la base real en solo lectura (05 §8) |

## 7. Agregados de la revisión 4 (proyecto nuevo, documento 16)
| # | Riesgo | Impacto | Probabilidad | Control |
|---|---|---|---|---|
| R-25 | Durante la transición se usan **dos sistemas** (lotes viejos en Streamlit y nuevos en el sistema nuevo): confusión sobre dónde registrar | Medio | Media | Arranque por lote (D20): cada lote vive en **un solo** sistema; la guía de uso lo indica; el sistema nuevo solo muestra sus lotes |
| R-26 | El dinero no continúa (caja, capital, Kárdex) si no se carga el historial | Medio | Alta si no se decide | D21 (saldos iniciales) |
| R-27 | Reportes comparativos que mezclen lotes viejos y nuevos no están disponibles en un solo sistema | Bajo | Alta si D1 = no | Comparar en Streamlit los lotes viejos; si hace falta todo junto, D1 = sí |
