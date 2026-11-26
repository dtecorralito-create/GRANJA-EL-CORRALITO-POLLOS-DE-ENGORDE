# 01 — Auditoría previa y arquitectura técnica — Granja de Pollos ERP multiplataforma

> **AVISO (2026-11-25):** el plan de trabajo vigente es **`PLAN-MVP.md`** (versión simplificada: una app web PWA, Supabase, TypeScript, sin offline ni push). Este documento queda como **referencia** de reglas, KPIs y pantallas; no hay que cumplirlo completo.

**Paquete `granja-erp` · Revisión 4 · 2026-11-25** · Enfoque: **proyecto nuevo desde cero** (documento 16) · Estado: **propuesta para aprobación** · Referencia de reglas: `granja-pollos-web` `main` = `0765e96`.

(complementaria) · Estado: **PROPUESTA para aprobación.** No se ha escrito código, no se ha borrado nada y no se ha tocado
la base de producción.

**Documentos de este paquete:**
- `01` — Auditoría y arquitectura, con la estructura del repositorio (este documento).
- `02` — Plan de implementación por fases.
- `03` — Matriz de equivalencia funcional.
- `04` — Matriz de permisos.
- `05` — Plan de datos, respaldo y recuperación (proyecto nuevo).
- `16` — **Enfoque definitivo: proyecto nuevo desde cero (manda sobre el resto).**
- `06` — Plan de pruebas.
- `07` — Riesgos y decisiones pendientes.
- `00` — Especificación funcional (fuente vigente; la copia en `granja-pollos-apk/` queda como histórica).
- `08` — Decisiones que requieren tu aprobación.
- `09` — Requisitos previos para iniciar.
- `10` — Diagramas.
- `11` — Seguridad y usuarios.
- `12` — Sin conexión en Android.
- `13` — Notificaciones.
- `14` — Inventario de la base.
- `15` — Informe de la revisión.

`ESPECIFICACION-FUNCIONAL.md` (corregida) es la descripción del negocio.

---

## 1. Auditoría de lo que existe hoy

### 1.1 Fuentes revisadas
| Fuente | Estado | Uso en el proyecto nuevo (solo como referencia; no se modifica) |
|---|---|---|
| Repositorio `granja-pollos-web`, `main` = `0765e96` (GitHub) | En producción en Streamlit Cloud | **Fuente de verdad del comportamiento** |
| `logica/` (18 módulos, unas 2 900 líneas; 82 `assert_` + 54 `raise ErrorNegocio` en `logica/` y `datos/`) | Python puro, sin Streamlit | Se traduce regla por regla (ver la matriz 03) |
| `datos/servicio.py` | 5 barreras de permisos, transacción `aplicar_plan`, caché R4 | Se reemplaza por RPC en la base |
| `datos/auth.py` + commit `64ebf3e` | Login estricto, revalidación del perfil cada 15 s, cookie firmada de 8 h | Se reemplaza por Supabase Auth en web y Android |
| `paginas/` (34 pantallas) | Interfaz Streamlit | Se rediseñan para web y Android |
| `supabase/` (TODO_EN_UNO + v2…v10) | Aplicadas en pruebas y en producción | **Especificación funcional** de las protecciones que el esquema nuevo debe tener desde la `0001`; no se aplican ni se modifican |
| `tests/` (422 pruebas según el commit `64ebf3e`) y `docs/auditoria/pruebas_vivas_*.py` | En verde | Fuente de los casos de prueba y de los datos de referencia |
| `docs/auditoria/kpis_referencia.json` | KPIs de referencia | Base del "golden master" de la equivalencia |
| `docs/ESTADO-ACTUAL.md`, `CONTRATO.md` | Vigentes | Reglas y contrato de datos |
| `proyectos/granja-pollos-apk/PLAN.md` y `ESPECIFICACION-FUNCIONAL.md` (24-nov) | Propuesta anterior (solo APK) | **Reemplazados** por este paquete; ver la corrección del §1.3 |

### 1.2 Cómo funciona hoy (resumen técnico)
- **Servidor:** Streamlit en Python. Lee todas las tablas (caché de 30 s por sesión) y, antes de escribir, relee datos
  frescos.
- **Escritura:**
  1. la lógica devuelve un **plan** (`insertar`, `actualizar`, `borrar`);
  2. `_verificar()` aplica 5 barreras;
  3. la RPC `aplicar_plan` (v7) lo ejecuta en **una transacción** con la **clave de servicio**, que vive solo en el
     servidor.
- **Integridad en la base:**
  - **v9:** triggers de aves vivas con bloqueo de lote, barrera de lote cerrado y totales calculados por la base;
  - **v8:** secuencia de facturas;
  - **v6:** foto del cierre;
  - **v5 y v10:** RLS por autor y usuario activo.
- **Cálculos (KPIs, costos, análisis):** en Python, en memoria, sobre todas las filas.
- **Usuarios:** Supabase Auth, con la tabla `perfiles` (rol y activo). El administrador crea las cuentas con contraseña
  temporal y cambio obligatorio.

### 1.3 Corrección a la especificación del 24-nov (encontrada en esta auditoría)
La lista de los 18 KPIs de la `ESPECIFICACION-FUNCIONAL.md` anterior **no coincidía** con el código: incluía "Desviación de
peso" y "Desviación de consumo", que **no son KPIs**, y le faltaban "Costo de alimento por libra" y "Precio mínimo de
venta". La lista correcta, tomada de `logica/kpis.py`, está en la matriz 03, grupo KPI, y en la especificación corregida.
**Lección:** ninguna regla se copia de memoria; todo sale del código y se prueba con el golden master.

### 1.4 Qué se reutiliza y qué se reconstruye
| Componente | Decisión | Motivo |
|---|---|---|
| Esquema de tablas | **Rediseñar desde cero** en una base nueva, tomando el modelo actual (14, Parte A) como punto de partida | Proyecto nuevo (16). La base actual no se toca |
| Datos históricos | **No se llevan por defecto**; carga única opcional (**D1**, 05 §5) | No es una migración del sistema |
| Migraciones v2–v10, con sus triggers de integridad (v9), facturas (v8), RLS (v5 y v10) y cierre (v6) | **Reimplementar sus reglas** en las migraciones propias del proyecto nuevo | Ya probaron su valor en vivo; se usan como especificación |
| `aplicar_plan` (v7) | **No se reproduce**: el proyecto nuevo usa una RPC por acción, con la misma garantía de transacción | Mejor control de permisos por acción |
| Lógica de negocio Python (`logica/`) | **Reconstruir** como RPC en SQL (lo que escribe) + paquete TypeScript compartido (lo que se muestra) | Web y Android deben usar las mismas reglas; la clave de servicio no puede ir en el cliente |
| KPIs y score (`kpis.py`) | **Reconstruir en SQL** (`kpis_lote`, `kpis_granja`), con prueba de equivalencia exacta contra Python | Una sola fuente para web, Android, reportes y foto del cierre |
| Pantallas Streamlit | **Reconstruir**: web (Next.js) y Android (Expo), con diseño propio para cada uno | Otra tecnología; las capacidades son las mismas |
| Barreras de `servicio.py` | **Reconstruir en la base**: `exigir_usuario_activo()`, `exigir_rol()` y comprobación de autor dentro de cada RPC | Ninguna regla crítica puede quedar solo en el frontend |
| Auth (cookie firmada y revalidación) | **Reconstruir**: web con `@supabase/ssr` (cookie httpOnly) y Android con SecureStore; revalidación en cada RPC | Corrige además el riesgo de la cookie legible por JavaScript |
| Pruebas Python (`tests/`) | **Reutilizar como generador del golden master** y como lista de casos | Cada caso pasa a pgTAP o Vitest |
| Scripts en vivo (`docs/auditoria/pruebas_vivas_*.py`) | **Reutilizar los escenarios** (tope de aves, concurrencia, JWT, lote cerrado) en el nuevo plan de pruebas | Ya demostraron fallos reales |
| `kpis_referencia.json`, `datos/demo.py` | **Reutilizar** como datos de prueba | Datos conocidos y verificados |
| Documentación vigente | Reescribir en 3 documentos vivos (§4) | Sin mezclar historia con instrucciones |

### 1.5 Funcionalidades, reglas o cálculos con riesgo de perderse (lista vigilada)
Todos están en la matriz 03 con una prueba obligatoria. Son los más fáciles de perder al cambiar de tecnología:

**KPIs y score:**
1. **Viabilidad:** con el lote cerrado usa *aves vendidas / iniciales*; con el lote activo, *(iniciales − mortalidad) /
   iniciales*.
2. **Edad del lote** = días desde el ingreso + `EDAD_INGRESO_DIAS`. Con el lote cerrado se cuenta hasta la **fecha de
   cierre**, no hasta hoy.
3. **Lote activo sin ventas:** los KPIs 5, 9, 10, 11, 12, 15 y 17 se muestran en "info". Los 10, 11, 15 y 17 quedan sin
   valor ("Se evalúa al vender o cerrar").
4. **GDP negativo** → rojo, con el aviso "revise el control de peso".
5. **Rendimiento:** si no hay peso vivo vendido, usa el parámetro `RENDIMIENTO_PCT`.
6. **CV:** excluye los outliers (`es_outlier = 'SI'`) y necesita al menos 2 pesos; usa la desviación estándar muestral
   (n − 1).
7. **Biomasa:** con el lote cerrado = lb vivas vendidas; con el lote activo = vivas × último peso. Su semáforo compara los
   dos últimos puntos de la serie.
8. **Densidad:** necesita `area`; es roja solo si supera `DENS_MAX + 2`.
9. **Precio mínimo** (KPI 16): semáforo propio según cuánto supera el precio promedio al mínimo (≥ 20 % verde, ≥ 0
   amarillo).
10. **Base de "aves" del costo por ave:** usa una regla específica (vendidas + vivas si está activo, etc.).
11. **Punto de equilibrio:** se calcula en aves y en %.
12. **ROI** se expresa en "x" (dólares recuperados por cada dólar), no en %.
13. **Score:** pesos RENT 25, ICA 20, VIAB 15, COSTO_LB 15, MARGEN_LB 10, PESO 10 y PCT_ALI 5. Niveles: Excelente ≥ 85,
    Bueno ≥ 70, Regular ≥ 55, Deficiente ≥ 40, Malo, con sus textos. También el **mérito** y el **veredicto**.
14. **`lbVendibles`:** corrige un fallo del Apps Script original. **No debe "volver" el fallo.**

**Ventas:**
15. **Autorizar una venta tiene un efecto secundario:** actualiza los parámetros `PRECIO_LB_DEFAULT` y, si el pesaje es
    real y el rendimiento está entre 0 y 150 %, también `RENDIMIENTO_PCT`.
16. **Anular una venta** desmarca sus pesajes pre-venta y, si estaba autorizada, devuelve las aves.

**Cálculos y orden:**
17. **Recálculo del costo de alimento:** el orden es la **fecha y luego el orden de la fila** (`_row`). En SQL hace falta un
    desempate estable; si no, dos movimientos del mismo día pueden dar otro costo. Ver el riesgo R-05.
18. **A7:** `es_entrega_lote` (salida de bodega o compra directa al lote) se usa en el costo, los KPIs, la conversión y el
    galpón.
19. **A8:** congelar los lotes cerrados, recalcular al reabrir, y costo 0 si no hay compras.
20. **A3:** editar o borrar bajas recalcula los controles de peso posteriores (biomasa y GDP).

**Repartos y bajas:**
21. **Repartos** de gasto de granja y de sanidad entre lotes: deben **sumar exacto**, incluido el redondeo.
22. **Dos versiones de bajas** (`api_bajas_guardar` y `api_bajas_guardar_v2`, esta con motivos). Hay que conservar las
    dos capacidades: con pesos y con motivo.

**Otras funciones que se pierden fácilmente:**
23. `perdida_mortalidad`: dinero perdido por las aves muertas.
24. `conversion_automatica`: la conversión semanal calculada sola.
25. `merma`: `estimar_peso_vivo` y `merma_real`, a partir del pesaje pre-venta.
26. **Retiro sanitario activo** → no se puede autorizar ninguna venta (`assert_sin_retiro`).
27. **Avisos:** los 8 tipos actuales (sacrificio, tratamientos, pesaje, mortalidad, entregas, cobros, consejos, alimento),
    con o sin dinero según el rol.

**Formatos y sesión:**
28. **Formatos:** "4,85 lb (2 200 g)", 1 lb = 453,59237 g, KG_TO_LB = 2,2046226218; USD; fechas dd/mm/aaaa.
29. **Seguridad de sesión** (`64ebf3e`):
    - un perfil ausente, desactivado o con rol inválido **no entra**;
    - un cambio de rol se aplica al momento;
    - una sesión abierta se corta al desactivar la cuenta.

---

## 2. Arquitectura técnica nueva

```
                ┌──────────── Vercel ────────────┐        ┌────────── Android (APK) ──────────┐
                │ apps/web  (Next.js + TS)        │        │ apps/movil (Expo + React Native)  │
                │ App Router, Server Components   │        │ Expo Router · TanStack Query      │
                │ @supabase/ssr (cookie httpOnly) │        │ SecureStore (sesión)              │
                │ TanStack Query (cliente)        │        │ expo-sqlite + COLA offline        │
                │ Solo URL + clave anon           │        │ expo-notifications (push FCM)     │
                └──────────────┬──────────────────┘        └───────────────┬───────────────────┘
                               │        packages/dominio (TS compartido):   │
                               │   tipos generados de la BD, esquemas zod,  │
                               │   unidades lb/g, formatos, textos, catálogos,
                               │   cliente RPC tipado, reglas de pantalla    │
                               └──────────────┬─────────────────────────────┘
                                              │ HTTPS + JWT del usuario
┌──────────────────────────────────── Supabase (por ambiente: dev / prod) ─────────────────────────────────────┐
│ Auth: usuarios y contraseñas COMPARTIDOS web/Android · sin registro público · cambio de clave obligatorio     │
│ PostgreSQL:                                                                                                   │
│  · Esquema NUEVO desde 0001 (modelo actual como base + mejoras aprobadas: id_operacion, auditoría…)          │
│  · RLS: lectura por rol; escritura directa del rol authenticated REVOCADA en tablas de negocio (fase final)   │
│  · RPC security definer = ÚNICA vía de escritura: exigir_usuario_activo → exigir_rol → idempotencia →         │
│    bloqueo de lote → validar → escribir → recalcular → auditar  (1 transacción)                               │
│  · Triggers v9 (aves vivas, lote cerrado) se mantienen como red de seguridad                                  │
│  · Funciones de cálculo: kpis_lote(id), kpis_granja(), costo_alimento(), seguimiento_lote(id)…               │
│  · Vistas sin dinero para operario (v_*_op)                                                                   │
│  · auditoria (inmutable) · operaciones (idempotencia)                                                         │
│  · pg_cron: avisos diarios (sacrificio, pesaje, alimento, cobros, retiros) → cola de notificaciones           │
│ Edge Functions (clave de servicio SOLO aquí): admin-usuarios, enviar-push (FCM vía Expo), exportar-respaldo,  │
│   reportes pesados                                                                                           │
│ Storage: reportes PDF/Excel, respaldos                                                                        │
└───────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### 2.1 Decisiones de arquitectura (propuestas)
- **Monorepo** con pnpm y Turborepo: un solo repositorio, dos apps y paquetes compartidos. Un cambio de regla se ve en las
  dos apps a la vez.
- **Las reglas viven en la base:**
  - cada acción del negocio es una RPC, y las apps solo validan formularios para comodidad;
  - las validaciones zod del paquete `dominio` repiten los mensajes, pero **la base decide**.
- **Los KPIs se calculan en SQL** (D3). Una sola implementación sirve a la web, a Android, a los reportes y a la foto del
  cierre, y se compara contra Python con el golden master.
- **Identificadores:**
  - se **conservan los ids de texto actuales**, para no tocar la historia;
  - las apps nuevas generan ids con el **mismo formato R3** (`PREFIJO-aammdd-hhmmss-<12 hex>`), también sin conexión;
  - además, cada operación lleva un `id_operacion` (UUID) para la idempotencia.
- **Sin conexión, solo en Android:**
  - cola en SQLite con las operaciones del galpón (registro diario, bajas, pesos, entregas de alimento, sanidad);
  - las operaciones de dinero exigen conexión;
  - los rechazos de la base quedan en "Requiere revisión" y nunca se pierden en silencio.
- **Web:** con conexión. Componentes de servidor para leer y Server Actions que llaman a RPC **con el JWT del usuario**. La
  clave de servicio **nunca** está en Vercel.
- **Notificaciones push en Android:**
  - Expo Notifications con FCM, que necesita un proyecto de Firebase (D6);
  - la tabla `dispositivos` (propuesta, CB-5) guarda el usuario, el token y la plataforma;
  - los eventos (trigger o pg_cron) generan filas en `notificaciones` y la Edge Function `enviar-push` las envía;
  - las preferencias por usuario se guardan en `avisos_config`;
  - llegan con la app cerrada si hay conexión y permiso.
- **Web:** avisos dentro de la app (campana). El push en el navegador es opcional, en una fase posterior (D7).
- **Ambientes:**
  - `dev` = **`granja-erp-dev`**, proyecto nuevo (**propuesta D2, sin aprobar**);
  - `prod` = **`granja-erp-prod`**, proyecto nuevo;
  - las bases actuales (`granja-pruebas`, `granja-pollos`) **no se usan ni se modifican** (16).
  - Vercel: `preview` usa dev y `production` usa prod. EAS: perfiles `preview` (dev) y `production` (prod).
- **Transición (sin base compartida):**
  - **arranque por lote** (D20): los lotes nuevos van al sistema nuevo y los lotes en curso terminan en Streamlit;
  - Streamlit se deja de usar cuando se cierran sus lotes y lo autorizas (05 §10);
  - queda como consulta histórica.
- **Respaldos:** una sola estrategia de 3 capas, definida en el documento 05 §6:
  - los respaldos automáticos de Supabase;
  - un volcado lógico semanal (GitHub Actions, D18);
  - un volcado previo a cada migración de la base de producción **nueva**.
  - La Edge Function `exportar-respaldo` solo genera el **Excel descargable** (REP-05). **No** es el respaldo de
    recuperación.

---

## 3. Estructura nueva del repositorio

**Repositorio nuevo:** `granja-erp`. El actual `granja-pollos-web` queda intacto como referencia y como golden master hasta
el retiro.

```
granja-erp/
├── apps/
│   ├── web/                     # Next.js (App Router) — Vercel
│   │   ├── app/(auth)/          # login, cambiar-clave
│   │   ├── app/(erp)/           # inicio, lotes/[id]/{ventas,gastos,ingresos,control,gestion}, bodega,
│   │   │                        # capital, kardex, usuarios, parametros, registros, informes, mensajes, avisos
│   │   ├── componentes/         # UI web accesible (tablas, formularios, gráficas)
│   │   └── lib/                 # supabase server/client (@supabase/ssr)
│   └── movil/                   # Expo (Expo Router) — APK
│       ├── app/                 # mismas rutas funcionales, diseño móvil
│       ├── componentes/         # UI táctil accesible (48 dp, contador −/+, chips)
│       ├── offline/             # SQLite, cola, sincronizador, estado de conexión
│       └── notificaciones/      # registro de token, permisos, manejo de toques
├── packages/
│   ├── dominio/                 # tipos BD generados, zod, unidades, formatos, catálogos, textos, cliente RPC
│   ├── ui-tokens/               # colores, tipografía, espaciados, semáforo (compartidos)
│   └── config/                  # eslint, tsconfig, prettier compartidos
├── supabase/
│   ├── migrations/              # 0001_… diseñadas desde cero (no copia de v1–v10)
│   ├── functions/               # admin-usuarios, enviar-push, exportar-respaldo
│   ├── tests/                   # pgTAP (permisos, reglas, concurrencia, equivalencia KPIs)
│   └── seed/                    # parámetros, catálogos, curva, datos de referencia (golden)
├── tests/
│   ├── golden/                  # salidas de referencia generadas desde la app Python actual
│   ├── e2e-web/                 # Playwright
│   └── e2e-movil/               # Maestro
├── docs/
│   ├── ESTADO.md                # estado vigente
│   ├── DECISIONES.md            # decisiones técnicas
│   └── OPERACION.md             # instalar, desplegar, respaldar, restaurar, soporte
├── .github/workflows/           # CI: tipos, lint, unitarias, pgTAP, e2e, build web, build APK
├── turbo.json · pnpm-workspace.yaml · package.json · .gitignore · README.md
```

### 3.1 Reglas de limpieza (sin archivos inútiles)
- **En el repositorio solo hay** código, migraciones, pruebas, el golden master y 3 documentos vivos.
- **Fuera del repositorio:** informes, planes, capturas y borradores van a la bóveda, en `documentos/granja-erp/`.
- **CI bloquea:**
  - archivos de más de 1 MB fuera de `assets/`;
  - `.env*` y `*.keystore`;
  - la cadena `service_role` en `apps/`;
  - archivos sin referencias (knip / ts-prune).
- **Migraciones aplicadas:** no se editan nunca; cada cambio es una migración nueva.
- **Bases nuevas:** dev y prod reciben las mismas migraciones desde la `0001`, en orden (05 §9). Nada se aplica a las
  bases del sistema actual.

## 4. Documentación viva
| Documento | Contenido |
|---|---|
| `docs/ESTADO.md` | Fases cerradas, migraciones aplicadas por ambiente, versión de la web y del APK, pendientes |
| `docs/DECISIONES.md` | Cada decisión aprobada: fecha, decisión, motivo y alternativas |
| `docs/OPERACION.md` | Instalación, despliegue en Vercel y EAS, respaldo y restauración, alta de usuarios, soporte |

---

## 5. Funcionamiento general (añadido en la revisión 2)

### 5.1 Cómo se comunican
- La web (Vercel) y Android (APK) hablan **directo con Supabase** por HTTPS, cada una con el **token del usuario**.
- No hay un servidor intermedio propio. Vercel solo sirve la web, y su servidor (Server Components y Actions) también llama
  a Supabase con el token del usuario.
- La clave de servicio solo existe en las Edge Functions.
- Diagrama: documento 10 §1.

### 5.2 Qué se comparte y qué es distinto
| Se comparte (una sola implementación) | Es distinto por plataforma |
|---|---|
| Base de datos, usuarios, roles, permisos (RLS) | Pantallas y navegación (escritorio frente a celular) |
| **Todas las reglas de negocio y validaciones definitivas** (RPC y triggers) | Componentes visuales (tabla web frente a tarjeta táctil) |
| KPIs, costos, cierre, avisos (funciones SQL) | Gráficas (librería web frente a nativa), con los mismos datos |
| `packages/dominio`: tipos generados, esquemas zod, formatos lb/g/USD/fecha, catálogos, textos, cliente RPC | Sin conexión, cola y SQLite (solo Android) |
| Contenido de las guías y los textos de ayuda | Notificaciones push (Android) frente a campana (las dos) |
| Matriz de equivalencia y golden master | Sesión: cookie httpOnly (web) frente a SecureStore (Android) |

### 5.3 Mismas capacidades con conexión (garantía)
Con conexión, **la web y Android ofrecen exactamente las mismas capacidades funcionales**. Cada fila de la matriz 03 tiene
dos columnas (Web y And) y **un módulo no se cierra hasta que las dos están en ✅**.

Las únicas diferencias admitidas son de **presentación** y las propias de cada plataforma:
- sin conexión y push: solo Android;
- impresión directa desde el navegador: solo la web.

Esas diferencias están marcadas "n/a" en la matriz.

### 5.4 Única fuente de verdad
- **Datos:** una sola base por ambiente. Las apps no tienen bases propias; la caché de Android es una copia de lectura y su
  cola son "solicitudes", no datos definitivos.
- **Reglas:** la base. Si una regla está en la app y en la base, **gana la base**. La copia en la app (zod) solo sirve para
  avisar antes; se genera desde el mismo paquete para las dos apps.
- **Cálculos:** las funciones SQL (D3). La app no recalcula los KPIs ni los costos.

### 5.5 Cómo se evita duplicar lógica
1. **Reglas que escriben o calculan:** solo en SQL. Una vez para las dos apps.
2. **Reglas de presentación** (formatos, unidades, textos, validación de formularios): solo en `packages/dominio`, que
   importan las dos apps.
3. **Tipos:** generados desde la base (`supabase gen types`). Si cambia una tabla, las dos apps dejan de compilar hasta
   adaptarse.
4. **El CI prohíbe** fórmulas de negocio dentro de `apps/`, con una lista de nombres vigilados (`calc_`, `kpi`, `costo`,
   `aves_vivas`) que solo pueden vivir en `packages/` o `supabase/`.

### 5.6 Actualizar las apps sin afectar los datos
- **Base de datos:** solo migraciones **expand → contract**:
  1. primero se **agrega** (columnas, funciones nuevas o RPC `_v2`);
  2. se actualizan las apps;
  3. cuando ninguna versión usa lo viejo, se retira, en una migración aprobada.
  - Nunca se borra ni se renombra en un solo paso.
- **RPC:** las firmas son estables. Un cambio incompatible crea `rpc_x_v2` y la vieja convive hasta que no quedan apps
  viejas.
- **Web:** cada despliegue en Vercel es inmediato y se puede volver a la versión anterior con un clic. No toca datos.
- **Android:**
  - **EAS Update** para los cambios de pantallas o lógica de presentación, sin reinstalar;
  - **APK nueva** solo si cambian permisos o módulos nativos;
  - la tabla `config_app.version_minima` (propuesta, CB-12) impide escribir con versiones viejas.
- **La cola offline** guarda la versión con la que se creó cada operación. La base acepta las operaciones de versiones
  soportadas y rechaza con un mensaje claro las demás, sin perderlas.
