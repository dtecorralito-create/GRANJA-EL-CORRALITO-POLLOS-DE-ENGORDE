# 02 — Plan de implementación por fases — Granja de Pollos ERP (web + Android)

> **AVISO (2026-11-25):** el plan de trabajo vigente es **`PLAN-MVP.md`** (versión simplificada: una app web PWA, Supabase, TypeScript, sin offline ni push). Este documento queda como **referencia** de reglas, KPIs y pantallas; no hay que cumplirlo completo.

**Paquete `granja-erp` · Revisión 4 · 2026-11-25** · Enfoque: **proyecto nuevo desde cero** (documento 16) · Estado: **propuesta para aprobación** · Referencia de reglas: `granja-pollos-web` `main` = `0765e96`.

· Estado: **PROPUESTA.** Nada se ejecuta sin aprobación. Requisitos previos: documento 09.

**Cómo se trabaja cada fase** (manual de estrategia):
1. Claude escribe un encargo autocontenido.
2. Codex construye.
3. Claude revisa el diff real y lo prueba.
4. Alexis aprueba.

Una fase a la vez.

**Regla de cierre de un módulo:** un módulo está **terminado solo cuando funciona en la web Y en Android**, y sus filas de la
matriz 03 están en verde en las dos.

**Ambientes:**
- **proyecto nuevo desde cero (16):** todo se construye y se prueba en **`granja-erp-dev`** (nuevo);
- a **`granja-erp-prod`** (nuevo) solo llegan migraciones aprobadas, en orden;
- las bases actuales **no se tocan**.

---

## Etapa 1 — Base de datos y seguridad

### Fase 1.1 — Repositorio, CI y golden master
- **Entregables:**
  - el monorepo `granja-erp` con la estructura del documento 01 §3, CI en verde y reglas de limpieza activas;
  - **golden master:**
    - un script que **ejecuta la lógica Python actual desde una copia local de solo lectura** (no se crea rama ni se
      modifica el repositorio actual; requisito P-07) sobre 3 conjuntos de datos: la demo, `kpis_referencia` y un
      conjunto de casos borde. **No usa datos de producción**;
    - guarda las salidas en JSON en `granja-erp/tests/golden/`: KPIs, score, mérito, veredicto, costos de alimento,
      aves vivas, mermas, repartos, avisos, seguimiento y pérdidas por mortalidad.
- **Se comprueba:** el CI pasa; el golden se regenera dos veces con el mismo resultado (es determinista).
- **Terminado:** existe la "foto" del comportamiento actual contra la que se medirá todo lo nuevo.

### Fase 1.2 — Esquema nuevo y RPC fundamentales
- **Entregables:**
  - `0001_esquema.sql`: las tablas del sistema nuevo, **diseñadas desde cero** a partir del modelo actual (14);
  - `0002_seguridad_integridad.sql`: RLS por rol, sin escritura directa (CB-3 reformulado), las protecciones de v5–v10
    (aves vivas, lote cerrado, facturas, usuario activo) y:
    - `exigir_usuario_activo()` y `exigir_rol()`;
    - **si se aprueban:** la tabla `operaciones` (idempotencia, **CB-1**) y la tabla `auditoria` (inmutable, **CB-11**);
    - las columnas `id_operacion`, `updated_by` y `updated_at`;
    - los índices faltantes que indique el asesor;
  - en las pruebas pgTAP, la plantilla de cada RPC.
- **Se comprueba:**
  - pgTAP;
  - Security Advisor y Performance Advisor de dev en 0 críticos;
  - los escenarios de la auditoría (tope de aves, lote cerrado, usuario desactivado) en pgTAP sobre la base nueva.
- **Terminado:** la base nueva está lista para recibir RPC. El sistema actual no se toca.

## Etapa 2 — Autenticación y usuarios compartidos

### Fase 2.1 — Auth y usuarios
- **Entregables:**
  - Edge Function `admin-usuarios`: crear (con contraseña temporal y sin validar el correo), editar nombre o rol,
    desactivar (revoca sesiones), reactivar y restablecer la contraseña;
  - `debe_cambiar_clave` en `app_metadata`;
  - **web:** login, cambio de contraseña obligatorio y middleware de sesión (`@supabase/ssr`);
  - **Android:** login, cambio obligatorio, SecureStore y bloqueo opcional con huella o PIN;
  - las dos apps revalidan el perfil: con un rol inválido, un perfil ausente o desactivado → se cierra la sesión (paridad
    con `64ebf3e`).
- **Se comprueba:**
  - un mismo usuario entra en la web y en Android con la misma contraseña;
  - al desactivarlo, su siguiente acción falla en las dos y se cierra la sesión;
  - un cambio de rol se aplica al momento.
- **Terminado:** las filas AUTH de la matriz 03 están en verde en las dos plataformas.

## Etapa 3 — Diseño y componentes

### Fase 3.1 — Design system de las dos plataformas
- **Entregables:**
  - `ui-tokens` compartidos: colores, semáforo con ícono y texto, y tamaños;
  - componentes web y móvil accesibles: botón, campo con unidad, contador, chips, fecha, tarjeta, semáforo, aviso,
    confirmación, estado vacío, tabla (web), gráfica con resumen en texto e indicador de conexión (Android);
  - navegación equivalente:
    - inicio con los lotes;
    - dentro de un lote: Ventas, Gastos, Ingresos, Control, Gestión;
    - menú Más.
- **Se comprueba:**
  - axe (web) y TalkBack (Android);
  - letra al 200 %;
  - alto contraste;
  - táctil de 48 dp.
- **Terminado:** la checklist de accesibilidad del documento 06 §5 está aplicada a todos los componentes.

### Fase 3.2 — Infraestructura de datos de las apps
- **Entregables:**
  - cliente RPC tipado (`packages/dominio`);
  - TanStack Query, con invalidación por lote;
  - mensajes de error de la base (`GRANJA_NEGOCIO:`) mostrados tal cual;
  - **Android (si se aprueban CB-6, CB-1 y D4):** SQLite, cola offline, sincronizador ordenado, estados (Pendiente,
    Enviado, Requiere revisión) e indicador de conexión;
  - **si se aprueban CB-12 y CB-14:** tabla `config_app` (versión mínima y mantenimiento) y bloqueo de la app con PIN o
    huella;
  - **notificaciones (si se aprueban CB-5 / D6 / CB-13):** tabla `dispositivos`, registro del token, Edge Function `enviar-push`, y una prueba de push con la
    app cerrada.
- **Terminado:** una RPC de prueba funciona online y offline (sin duplicar), y llega un push de prueba con la app cerrada.

## Etapa 4 — Módulos (cada uno: RPC + web + Android + pruebas, en ese orden)

| Fase | Módulo | RPC y funciones de base principales | Offline en Android |
|---|---|---|---|
| 4.1 | **Lotes** (crear con el día 0, editar, listar, tarjetas, etapas, sacrificio) | `rpc_crear_lote`, `rpc_editar_lote`, `vista_tarjetas_lote` | Ver: sí (caché). Crear: no |
| 4.2 | **Operación diaria:** registro diario, bajas (con pesos y con motivo), control de peso, pesaje pre-venta, recálculo de controles (A3) | `rpc_registro_diario`, `rpc_bajas`, `rpc_editar_baja`, `rpc_borrar_baja`, `rpc_control_peso`, `rpc_pesaje`, `recalcular_controles_peso()` | **Sí** |
| 4.3 | **Alimento y bodega:** compras, entregas, ajustes, inventario, costo promedio, A7, A8, cuánto darles, calculadora, conversión semanal y automática | `rpc_mov_alimento`, `recalcular_costos(tipo)`, `inventario()`, `plan_alimento()`, `rpc_conversion` | Entregas: **sí**. Compras: no |
| 4.4 | **Sanidad:** tratamientos, vacunas, retiro, reparto de costo, anular, borrar, calendario | `rpc_sanidad`, `rpc_sanidad_reparto`, `rpc_anular_sanidad`, `retiro_activo()` | **Sí** (sin costo) |
| 4.5 | **Ventas, encargos y cobros:** estados, autorización (con el efecto en los parámetros), anulación, entrega, pagos, factura, clientes, merma, precio recomendado | `rpc_venta`, `rpc_encargo`, `rpc_autorizar_venta`, `rpc_anular_venta`, `rpc_entregar`, `rpc_pago`, `rpc_borrar_venta` | No (requiere conexión) |
| 4.6 | **Gastos e ingresos:** de lote y de granja (reparto exacto), categorías, bodega de insumos, ingresos extra | `rpc_gasto`, `rpc_gasto_granja`, `rpc_categoria`, `rpc_ingreso` | No |
| 4.7 | **Capital y Kárdex:** movimientos, saldo, autonomía, Kárdex anual | `rpc_capital`, `kardex(anio)`, `capital_resumen()` | No |
| 4.8 | **KPIs, score, mérito, veredicto, seguimiento ("¿Cómo va?"), pérdidas por mortalidad, panel, comparativo, consolidado de la granja, gráficas** | `kpis_lote(id)`, `kpis_granja()`, `seguimiento_lote(id)`, `perdida_mortalidad(id)`, `dashboard()` | Ver: última copia en caché |
| 4.9 | **Cierre y reapertura:** validar, cerrar con foto, cambiar fecha, reabrir con recálculo A8 | `rpc_validar_cierre`, `rpc_cerrar_lote`, `rpc_cambiar_fecha_cierre`, `rpc_reabrir_lote` | No |
| 4.10 | **Reportes e informes:** PDF y Excel por tema, informe del lote, comparativo, consolidado, respaldo | `exportar-respaldo` y generación en la app | No |
| 4.11 | **Avisos y notificaciones:** los 8 tipos actuales, preferencias, push en Android, campana en la web, consejos | `avisos(usuario)`, pg_cron, `enviar-push` | Ver: caché |
| 4.12 | **Mensajes internos** | `rpc_mensaje`, `rpc_marcar_mensaje`, `bandeja()` | No |
| 4.13 | **Administración:** parámetros, curva de referencia, usuarios (de la 2.1), registros (corregir o borrar con control), auditoría | `rpc_parametro`, `rpc_curva`, consulta de `auditoria` | No |
| 4.14 | **Guías y ayuda:** manejo por etapas, consejo del día, enfermedades, "¿Qué significa?" | Contenido incluido en la app | **Sí** (sin conexión) |

**Para cada fase 4.x:**
- **Entregables:**
  - la migración `00NN_<modulo>.sql` con sus RPC;
  - pgTAP de las reglas y permisos del módulo;
  - las pantallas web y Android;
  - Vitest del paquete `dominio`;
  - Playwright (web) y Maestro (Android) del recorrido principal;
  - la actualización de la matriz 03.
- **Se comprueba:**
  - **equivalencia con el golden master**: 0 diferencias;
  - permisos según la matriz 04, para admin, operario, operario desactivado y anónimo;
  - concurrencia, cuando el módulo escribe inventario o dinero;
  - modo avión en Android, en los módulos offline.
- **Terminado:** todas sus filas de la matriz 03 están en ✅ en las dos plataformas.

## Etapa 5 — Pruebas funcionales y de seguridad (ambas plataformas)

### Fase 5.1 — Regresión integral
- Toda la matriz 03 se ejecuta de punta a punta en la web y en Android.
- Carga con 20 y 40 usuarios simultáneos (mezcla de web y Android) y sincronización offline masiva: 200 operaciones en
  cola, sin duplicados.

### Fase 5.2 — Seguridad
- Revisión adversarial de Codex.
- OWASP ASVS (web) y MASVS (Android).
- Pruebas de escritura directa con token, de una APK modificada y de una sesión robada.
- Advisors en 0 críticos.
- Búsqueda de secretos en los bundles.

### Fase 5.3 — Rendimiento medido
- Abrir un lote < 1,5 s (4G), guardar < 1 s, APK < 40 MB y LCP web < 2,5 s, **con números documentados**. A diferencia de R4,
  aquí sí se mide.

## Etapa 6 — Arranque en producción (proyecto nuevo; ver los documentos 16 §4 y 05)

### Fase 6.1 — Preparar la producción nueva
- Crear `granja-erp-prod`.
- Aplicar las migraciones del proyecto (las mismas que en dev).
- Cargar la semilla (parámetros, curva y catálogos).
- Crear los usuarios.
- Registrar los **saldos iniciales** (D21).
- **Solo si D1 = sí:** carga única del historial, validada (05 §5 y §8).

### Fase 6.2 — Piloto (= beta interna)
- El **primer lote nuevo** se lleva **solo** en el sistema nuevo (D20), en la web y en Android:
  - la web en su dirección de Vercel, solo para los usuarios de la granja;
  - la APK por enlace de EAS.
- Los lotes en curso siguen en Streamlit. **No hay doble registro.**
- Duración: 14 días como mínimo (PUB-01, PUB-04). Se revisan los KPIs del lote piloto contra lo esperado, y los errores en
  Sentry.

### Fase 6.3 — Uso pleno y fin del sistema actual
- Todos los lotes nuevos van al sistema nuevo.
- Streamlit se deja de usar cuando se cierren sus lotes en curso y lo autorices (05 §10).
- Queda como consulta histórica o se archiva.

## Etapa 7 — Auditoría integral y publicación

### Fase 7.1 — Auditoría integral
- La matriz 03 completa, la matriz 04 probada, los planes 05 y 06 cumplidos, y la revisión independiente de Codex.

### Fase 7.2 — Publicación
- **Web:** dominio en Vercel.
- **Android:** la beta interna ocurrió en el piloto (Fase 6.2); aquí queda la versión definitiva por enlace y, si se
  decide, la Play Store (D8).
- Sentry en las dos.

### Fase 7.3 — Operación continua
- Respaldo semanal y restauración de prueba mensual.
- Revisión de Sentry y de los advisors cada semana.
- Dependencias al día cada mes.
- `docs/ESTADO.md` actualizado.

---

## Orden de dependencias (resumen)
`1.1 → 1.2 → 2.1 → 3.1 → 3.2 → 4.1 → 4.2 → 4.3 → 4.4 → 4.5 → 4.6 → 4.7 → 4.8 → 4.9 → 4.10 → 4.11 → 4.12 → 4.13 → 4.14 → 5.x → 6.x → 7.x`

**Por qué en ese orden:**
- La 4.8 (KPIs) depende de 4.1 a 4.7, porque usa todos sus datos.
- La 4.9 (cierre) depende de la 4.8, porque la foto guarda los KPIs.
- La 4.11 (avisos) depende de casi todo.

---

## Nota de coherencia (añadida en la revisión 2, vigente en la 3)
- **Fin del sistema actual:** la única referencia válida es la **Etapa 6** (piloto en la 6.2, fin en la 6.3) y el 05 §10.
  **No hay convivencia sobre la misma base** (16).
- **Sesión:** 8 horas absolutas, igual que hoy (11 §2). Android tiene una alternativa pendiente (D16).
- **Desempate del costo de alimento:** pendiente de decisión (CB-10, documento 08). Hasta decidirlo, **no empieza la
  Fase 4.3**.
- **Especificación:** la vigente es `granja-erp/00-ESPECIFICACION-FUNCIONAL.md`.
