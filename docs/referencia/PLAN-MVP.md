# PLAN MVP — Granja de Pollos (versión simplificada para vibecoding)

**2026-11-25 · Versión 2 · Estado: ✅ APROBADO por Alexis (2026-11-25), con H1 = Cloudflare, H2 = (a) entregas simples de
alimento, H4 = sin historial, H5 = la app actual sigue con los lotes en curso y el piloto va solo en la nueva.**
**La programación todavía NO ha empezado:** requiere tu autorización expresa para iniciar la Semana 1.
**Este plan reemplaza al paquete 00–16 como plan de trabajo.** Esos documentos quedan como **referencia** de las reglas de
negocio, las fórmulas de los KPIs y las pantallas (sobre todo el `00`, el `03` y el código de la app actual).

**Cambios de la versión 2** (pedidos por Alexis):
1. **RLS como barrera efectiva:** las operaciones normales usan **el contexto del usuario autenticado**; los permisos se
   validan **también en la base**; las funciones privilegiadas solo para acciones administrativas concretas.
2. **Controles contra operaciones duplicadas** en bajas, autorización de venta, entrega de alimento, cobro y cierre de lote.
3. **Sin aceptar el riesgo de concurrencia:** protección **transaccional en PostgreSQL** para que **nunca** se registren más
   aves de las disponibles.

## 1. Objetivo
**Una sola app web**, instalable en el celular (PWA), **gratis de montar**, que en pocas semanas permita llevar **un lote
piloto completo**:
- registro diario;
- bajas;
- pesos;
- alimento entregado;
- ventas con autorización y cobros;
- KPIs principales;
- cierre.

Cada semana, algo que puedas usar.

## 2. Restricciones
- **Sin modo offline:** hay internet en toda la granja. Si falla la red, la app avisa "No se guardó, inténtalo de nuevo", y
  reintentar es seguro (§5).
- **Base de datos: Supabase**, plan gratis (base de datos + usuarios).
- **Un solo repositorio y una sola app.** Nada de monorepo.
- **Lenguaje:** TypeScript para casi todo. **Excepción deliberada:** **una función SQL pequeña por cada operación crítica**
  (4 en total, §5). Es el único lugar donde la base puede garantizar la atomicidad. Ninguna otra lógica va en SQL.
- **PWA en lugar de una app Android nativa.** Si algún día hace falta una APK, se envuelve la PWA con Capacitor.
- **Avisos por WhatsApp (enlace) o correo**, sin push.
- **Pruebas automáticas solo en lo crítico:**
  - permisos;
  - tope de aves **con dos operaciones simultáneas**;
  - autorizar venta;
  - duplicados;
  - cierre.

## 3. Stack (todo gratis)
| Pieza | Elección | Costo | Nota |
|---|---|---|---|
| App | **Next.js + TypeScript** (App Router, Server Actions) | Gratis | |
| Estilos | Tailwind CSS | Gratis | |
| Base de datos y usuarios | **Supabase Free** (Postgres + Auth) | Gratis | Se pausa tras 7 días sin uso. Con uso diario no pasa, y además habrá un ping semanal |
| Conexión a Supabase | `@supabase/ssr`: la sesión del usuario en una cookie httpOnly | Gratis | Cada consulta va **con el token del usuario**, así que RLS aplica |
| Hosting | **Decisión H1:** Cloudflare (recomendado) o Vercel Hobby | Gratis | Ver §11 |
| Ping anti-pausa | GitHub Actions cron (1 vez por semana) | Gratis | |
| Gráficas | Recharts | Gratis | |
| PWA | manifest + ícono | Gratis | "Agregar a pantalla de inicio" |
| Pruebas críticas | Vitest contra el Supabase de desarrollo | Gratis | |

## 4. Seguridad: RLS como barrera real
```
Celular / PC (PWA)
    │  HTTPS + cookie de sesión (httpOnly)
    ▼
Next.js (Server Actions en TypeScript)
    │  usa el TOKEN DEL USUARIO (no la clave de servicio) en las operaciones normales
    ▼
Supabase (Postgres)
    ├─ RLS en TODAS las tablas, con políticas por rol, autor y usuario activo  ← la barrera real
    ├─ 4 funciones atómicas para las operaciones críticas (§5)                ← concurrencia y duplicados
    └─ Auth (usuarios)
```

**Reglas:**
1. **Operaciones normales = contexto del usuario.** Next.js llama a Supabase **con la sesión del usuario**. La base sabe
   quién es (`auth.uid()`) y **RLS decide** qué puede leer y escribir. Aunque alguien se saltara la interfaz, la base no le
   deja hacer lo que su rol no permite.
2. **Los permisos se validan en la base** con dos funciones de ayuda: `es_admin()` y `usuario_activo()`, que leen
   `perfiles`. **Usuario desactivado = RLS no le permite nada.**
3. **Políticas RLS del MVP** (resumen; las mismas reglas de la app actual, matriz `04`):
   | Tabla | Admin activo | Operario activo |
   |---|---|---|
   | `lotes` | todo | ver; crear |
   | `registro_diario`, `control_peso` | todo | ver; crear; editar y borrar **los suyos** |
   | `bajas` | ver; borrar | ver; **crear solo por la función atómica** |
   | `entregas_alimento` | todo (con costo) | ver sin costo (vista); crear sin costo |
   | `ventas` | todo | ver sin montos (vista); crear "En progreso"; entregar o borrar **las suyas** en progreso |
   | `pagos_venta` | todo | **solo** el pago automático de su venta nueva en efectivo o transferencia |
   | `gastos_lote`, `lotes_cerrados`, `parametros` (escritura) | todo | nada (gastos) / ver (parámetros) |
   | Cualquier tabla de un **lote cerrado** | solo cobros | nada |
4. **Funciones privilegiadas (clave de servicio)** solo en el servidor y solo para:
   - **crear, desactivar y restablecer usuarios** (Supabase Auth Admin);
   - la carga inicial de parámetros y curva.
   - Nada más usa la clave de servicio. Nunca llega al navegador.
5. **Sesión:** 8 horas como máximo (como hoy) y cambio de contraseña obligatorio al primer ingreso.
6. **El operario no ve dinero:**
   - lee **vistas sin columnas de dinero**, protegidas también por RLS;
   - el servidor tampoco las envía;
   - son dos capas.

## 5. Concurrencia y duplicados: 4 operaciones atómicas en PostgreSQL
**El problema (tu ejemplo):**
- hay 100 aves;
- A registra 60 bajas y B autoriza una venta de 50;
- si los dos leen "100" antes de guardar, se registran 110 salidas;
- releer antes de guardar **no lo evita**: solo una transacción con **bloqueo** en la base lo impide.

**La solución (pequeña y suficiente):** cada operación crítica es **una función SQL corta**:
- la llama el servidor **con el token del usuario**, así que RLS y los permisos siguen aplicando;
- dentro, en **una sola transacción**, hace:
  1. `select … from lotes where id = … for update`: **bloquea el lote**. Si otra operación del mismo lote está en curso,
     esta **espera** a que termine;
  2. comprueba los permisos (`usuario_activo()`, y `es_admin()` donde corresponde) y que el lote no esté cerrado;
  3. **recalcula las aves vivas con los datos ya actualizados** (iniciales − bajas − aves de ventas autorizadas);
  4. si no alcanzan → **rechaza** con "Solo hay N aves vivas" y no guarda nada;
  5. si alcanzan → guarda;
  6. al terminar, libera el bloqueo.

Con tu ejemplo: A bloquea, guarda 60 y quedan 40. B espera, recalcula **40**, y su venta de 50 se **rechaza**.
**Nunca 110.**

| Función | Qué protege | Contra duplicados |
|---|---|---|
| `registrar_bajas(lote, cantidad, motivo, …, id_operacion)` | Tope de aves; lote abierto | `id_operacion` único |
| `autorizar_venta(venta, id_operacion)` (solo admin) | Tope de aves; lote abierto; la venta sigue "En progreso" | La venta solo pasa de "Progreso" a "Autorizada" **una vez**: la segunda vez responde "ya estaba autorizada" sin descontar de nuevo |
| `cerrar_lote(lote, confirmacion, id_operacion)` (solo admin) | 0 aves vivas, sin ventas pendientes, gastos confirmados; foto de KPIs | El lote solo pasa de "Activo" a "Cerrado" **una vez**; una sola foto |
| `registrar_cobro(venta, monto, id_operacion)` (solo admin) | El cobro no supera el saldo | `id_operacion` único |

**La entrega de alimento** no afecta a las aves, así que no necesita bloqueo de lote. Se protege contra duplicados con un
`id_operacion` único en la tabla.

**Cómo funciona el control de duplicados** (simple):
- Cuando se abre un formulario de bajas, entrega, cobro, autorización o cierre, la app genera **un código único**
  (`id_operacion`, UUID) para **ese envío**.
- Si el botón se pulsa dos veces, la red se corta y se reintenta, o se recarga la página, **el código es el mismo**.
- La base tiene una **restricción `unique`** sobre ese código: el segundo intento **no crea nada nuevo** y la app muestra
  "Ya estaba registrado".
- Autorizar y cerrar son, además, **cambios de estado de una sola vez**: no se pueden repetir.

**Qué sigue siendo TypeScript:** pantallas, formularios, cálculos de KPIs para mostrar, filtros y reportes, y todo lo que no
cambia las aves ni el dinero de forma crítica. **SQL:** solo estas 4 funciones + `es_admin()` / `usuario_activo()` + RLS.

**Trazabilidad mínima:** todas las tablas llevan `created_by` y `created_at`; ventas y lotes llevan `autorizado_por` /
`autorizado_en` y `cerrado_por` / `cerrado_en`. Una auditoría inmutable completa queda para la Fase 2.

## 6. Datos (tablas del MVP)
| Tabla | Para qué | Protección especial |
|---|---|---|
| `perfiles` | Nombre, correo, rol, activo | Solo el admin cambia el rol y el estado (función privilegiada) |
| `lotes` | Ingreso, aves iniciales, genética, galpón, área, días objetivo, costo de pollitos, peso inicial, estado, fecha de cierre, `cerrado_por` / `cerrado_en` | Se bloquea en las funciones atómicas |
| `registro_diario` | Consumo, tipo de alimento, agua, temperatura, observación | RLS |
| `bajas` | Fecha, motivo (14), peso opcional, **`id_operacion` único** | Solo por `registrar_bajas` |
| `control_peso` | Muestra, peso promedio, referencia de la curva, desviación | RLS |
| `entregas_alimento` | lb entregadas y costo por lb (sin bodega; H2), **`id_operacion` único** | RLS + único |
| `ventas` | Cliente (texto), aves, peso, precio, forma de pago, estado, entregado, `autorizado_por` / `autorizado_en` | Autorización solo por `autorizar_venta` |
| `pagos_venta` | Abonos, **`id_operacion` único** | Cobros solo por `registrar_cobro` (salvo el pago automático de la venta nueva) |
| `gastos_lote` | Gastos simples del lote | Solo admin |
| `parametros`, `tabla_referencia` | Semáforos, valores por defecto y curva (datos de la app actual) | Escritura solo admin |
| `lotes_cerrados` | Foto de los KPIs al cerrar | Solo por `cerrar_lote` |

**Aves vivas:** se calculan siempre a partir de los registros. No se guarda un total que se pueda desfasar (lección R2).

## 7. KPIs del MVP (10)
Las fórmulas se copian tal cual de `logica/kpis.py` de la app actual. La verificación se hace a mano: comparar 2 lotes en una
hoja de cálculo.

| # | KPI | ¿Lo ve el operario? |
|---|---|---|
| 1 | Viabilidad % | Sí |
| 2 | Mortalidad % | Sí |
| 3 | Alimento por libra de pollo (ICA) | Sí |
| 4 | Engorde por día (GDP) | Sí |
| 5 | Libras de pollo en pie (biomasa) | Sí |
| 6 | Peso actual frente a la curva (desviación %) | Sí |
| 7 | Costo por libra producida | No |
| 8 | Margen por libra | No |
| 9 | Rentabilidad % | No |
| 10 | Costo por ave | No |

**Excepción:** los KPIs de la **foto del cierre** los calcula `cerrar_lote` en la base, dentro de la misma transacción, para
que la foto quede exacta. Se comparan con los de pantalla en la prueba de cierre.

## 8. Plan semana a semana
| Semana | Entregable que puedes usar | Pruebas críticas |
|---|---|---|
| **S1** | App publicada e instalable; **login** admin y operario; cambio de contraseña; el admin crea y desactiva usuarios; **RLS con `es_admin()` y `usuario_activo()` en todas las tablas**; ping anti-pausa | Un operario no lee datos de admin **directo en la base**; un desactivado no lee ni escribe nada |
| **S2** | **Lotes:** crear, lista, **tarjeta** (día X de N, etapa, vivos, bajas, fecha de sacrificio) | Manual |
| **S3** | **Operación diaria:** registro diario, **bajas** (función atómica, motivos, contador − / +) y **control de peso** | **Bajas simultáneas sobre el tope** (por ejemplo, 2 × 60 sobre 100 → una se rechaza); **doble envío** de las mismas bajas → 1 registro |
| **S4** | **Entregas de alimento** (con control de duplicados) + **KPIs productivos** (1–6) y gráfica de peso frente a la curva | Doble envío de una entrega → 1 registro; comparación de KPIs con la app actual (1 lote) |
| **S5** | **Ventas:** crear (operario), **autorizar (función atómica)**, anular, entregar, **cobros** (función atómica); **gastos del lote** | **Tu ejemplo:** 60 bajas + venta de 50 sobre 100 aves, a la vez → **nunca 110**; autorizar dos veces → descuenta una sola vez; cobro duplicado → 1 |
| **S6** | **KPIs de dinero** (7–10) + **cierre** (función atómica, foto) + reabrir | Cierre con aves vivas → rechazado; cierre doble → una foto; lote cerrado → nada se modifica (salvo cobros) |
| **S7** | Pulido + **piloto con un lote real** | Comparación de KPIs con la app actual (2 lotes) |

## 9. Pruebas
- **Automáticas** (Vitest contra el Supabase de desarrollo):
  - RLS por rol y para un usuario desactivado;
  - **concurrencia real**: dos llamadas a la vez, en paralelo;
  - duplicados;
  - autorizar venta;
  - cierre.
  - Son pocas, pero son las que protegen las aves y el dinero.
- **Manuales:** una lista de 10–15 pasos por semana, en el celular y en la PC.
- **KPIs:** 2 lotes comparados con la app actual en una tabla.

## 10. Fase 2 y fuera de alcance
**Fase 2 (cuando el MVP esté en uso):**
- bodega con inventario y costo promedio (con su propia protección de stock);
- sanidad con retiro;
- reportes PDF y Excel;
- capital y Kárdex;
- comparativo de lotes;
- los 8 KPIs restantes y el score;
- pesaje pre-venta y merma;
- encargos y clientes;
- conversión semanal;
- avisos por WhatsApp o correo;
- mensajes;
- guías;
- parámetros editables;
- auditoría completa;
- APK con Capacitor.

**Fuera de alcance:** offline, push, apps nativas, monorepo, golden master automatizado, Playwright y Maestro.

## 11. Decisiones (✅ aprobadas el 2026-11-25)
| # | Decisión | Opciones | Recomendación |
|---|---|---|---|
| **H1** | Hosting | **Cloudflare** (gratis, permite uso comercial; Next.js necesita un adaptador) · **Vercel Hobby** (más simple; sus términos son para uso no comercial) | **Cloudflare** |
| **H2** | ¿Alimento en el MVP? (sin él no hay ICA ni costo por libra) | (a) Entregas simples con su costo por lb · (b) Sin alimento | **(a)** |
| ~~H3~~ | ~~Aceptar el riesgo de concurrencia~~ | **Resuelto por ti:** protección transaccional (§5) | — |
| **H4** | ¿Datos históricos en la app nueva? | No · Sí | **No** en el MVP |
| **H5** | ¿Y la app actual? | Sigue con los lotes en curso; el lote piloto va **solo** en la app nueva | Así |

## 12. Qué se reutiliza del trabajo anterior
- **Reglas, mensajes y fórmulas:** de la app actual y de `granja-erp/00`.
- **Parámetros y curva:** sus valores actuales.
- **Lista de funciones y pantallas:** `granja-erp/03`, como menú para elegir qué entra en cada fase.
- **Lecciones de la auditoría:** aves vivas calculadas (R2); bloqueo por lote (v9); RLS por rol y autor (F2 y v5); usuario
  desactivado (v10); lote cerrado intocable (A2).
