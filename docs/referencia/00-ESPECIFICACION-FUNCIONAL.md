# 00 — ESPECIFICACIÓN FUNCIONAL — Granja de Pollos ERP (Web + Android)

> **AVISO (2026-11-25):** el plan de trabajo vigente es **`PLAN-MVP.md`** (versión simplificada: una app web PWA, Supabase, TypeScript, sin offline ni push). Este documento queda como **referencia** de reglas, KPIs y pantallas; no hay que cumplirlo completo.

**Paquete `granja-erp` · Revisión 4 · 2026-11-25** · Enfoque: **proyecto nuevo desde cero** (documento 16) · Estado: **propuesta para aprobación** · Referencia de reglas: `granja-pollos-web` `main` = `0765e96`.

> **Fuente vigente (revisión 3).**
> - Esta especificación describe el negocio y vale **igual para la web y para Android**.
> - **Si hay diferencias, mandan:** el código actual de `granja-pollos-web` (`main` = `0765e96`), la matriz 03
>   (equivalencia), la matriz 04 (permisos) y los anexos 11 (seguridad), 12 (offline) y 13 (notificaciones).
> - **Correcciones de esta revisión que reemplazan lo que diga abajo:**
>   - contraseña mínima de **8** caracteres con letras y números (no 10; ver CB-8);
>   - no existe "olvidé mi contraseña" (la restablece el admin; ver CB-9);
>   - el operario **sí** crea el pago automático de su venta nueva en efectivo o transferencia (04);
>   - sesión de **8 h absolutas** (11);
>   - los avisos son los **8 tipos actuales** (13);
>   - lo que funciona sin conexión está en el anexo 12.

Cambios de la revisión 3: identificadores, modelo, permisos y avisos alineados con 03, 04, 13 y 14. **Ahora es parte del paquete `proyectos/granja-erp/` (web + Android).** Describe **todo lo que la app debe hacer**: reglas, pantallas, datos, permisos, KPIs y avisos.

**Proyecto nuevo desde cero (16).** **Referencia de las reglas:** la app Streamlit actual (`proyectos/granja-pollos-web`, `main`), su contrato (`docs/CONTRATO.md`) y las decisiones
aprobadas en la auditoría (A2–A8, R1–R4, F2, v10).

> **Regla de equivalencia:** donde este documento dice "igual que la app actual", la fórmula exacta se copia de
> `logica/*.py` del proyecto viejo. Se comprueba con el conjunto de referencia de KPIs (`docs/auditoria/kpis_referencia.json`):
> **0 diferencias** antes de aceptar la fase.

---

## 1. Usuarios y roles

| Rol | Quién | Idea general |
|---|---|---|
| **Administrador** | Alexis (dueño) | Ve y hace todo, incluido el dinero. Es el único que autoriza, anula, cierra, reabre y configura. |
| **Operario** | Personal del galpón | Registra la operación diaria y crea ventas. No ve dinero, ni costos ni márgenes. |
| *(Desactivado)* | Ex-personal | No puede escribir nada; su sesión se cierra en su siguiente acción. |

## 2. Permisos
**La matriz oficial es el documento 04** (validada contra el código). Esta especificación **no la repite**, para no
contradecirla.

**Resumen:**
- **El administrador hace todo.**
- **El operario:**
  - registra la operación del galpón y crea ventas en Progreso o Encargo;
  - entrega y borra solo **sus** ventas (nunca una anulada);
  - al guardar **su** venta nueva en efectivo o transferencia, crea **el pago automático** de esa venta;
  - **no ve dinero.**
- **Una cuenta desactivada no escribe nada.**
- **En un lote cerrado:** solo se permiten los cobros (admin).

## 3. Navegación y pantallas

**Inicio (al entrar):**
- **Balance general**, solo admin: ingresos, gastos y resultado de los lotes activos, con la etiqueta Ganancia o Pérdida.
- **Mis lotes**: pestañas Activos y Finalizados. Cada tarjeta muestra:
  - etapa (Inicial, Crecimiento, Engorde, Finalizador) y estado;
  - genética;
  - **Día X de N** (N = días objetivo), con barra de etapas y "faltan N días";
  - **vivos de iniciales** y bajas;
  - 🍽️ **Hoy deben comer**: lb totales, bultos y g por pollo × vivos;
  - ⚖️ **Último peso** (g y lb, fecha, día) frente al esperado ese día;
  - 🎯 **Esperado hoy** y 🏁 **esperado al sacrificio**;
  - fecha estimada de sacrificio;
  - botón **Abrir lote**.
- Botón **+ Nuevo lote**.
- **Accesos rápidos**, con un lote elegido: Registro diario, Bajas, Control de peso, Pesaje pre-venta, Cuánto darles,
  Sanidad, Conversión, Cómo va el lote.
- **Indicador de conexión** y **campana de avisos** con contador.

**Dentro del lote:** barra inferior fija:
- **Ventas**;
- **Gastos** (admin);
- **Ingresos** (admin);
- **Control**: Pesos · Alimentación · Mortalidad · Tratamientos · Conversión · ¿Cómo va?;
- **Gestión**: Resumen con gráficas · Reportes · Bodega · Cierre (admin).

**Menú "Más":**
- para todos: Calculadora de alimento, Guía de manejo por etapas, Enfermedades comunes, Avisos, Mensajes, Mi perfil;
- solo admin: Capital, Kárdex, Usuarios, Parámetros, Curva de referencia, Categorías de gasto, Auditoría (**propuesta, CB-11**), Copia de
  seguridad.

**Registros:** listado filtrable por tabla y fecha para corregir o borrar registros, según los permisos.

## 4. Modelo de datos (añadido en la revisión 3)

### 4.1 Modelo de datos del sistema actual = punto de partida del diseño (proyecto nuevo, 16)
La lista exacta de las **19 tablas actuales**, con sus columnas, relaciones, políticas, funciones, triggers e índices, está
en el **documento 14 §A**, generado desde los SQL. **Esa es la fuente**; esta especificación no la repite, para no
contradecirla.
- **El esquema nuevo se diseña desde cero** (base nueva), **reproduciendo las mismas entidades y columnas útiles** del sistema
  actual (por ejemplo, `id_lote`, `id_galpon`, `estado_venta`, `peso_pesado_lb`), para conservar las reglas y permitir la
  carga del historial si se aprueba (D1). Las mejoras están en el §4.3.
- Pesos en **lb** y dinero en **USD**, como hoy.
- **Clientes:** hoy **no hay tabla de clientes**. El nombre del cliente es **texto libre** en cada venta (`ventas.cliente`,
  por defecto "Consumidor final"), junto con `telefono` y `lugar_entrega`.
  - **`ventas_v2.clientes` no es una tabla:** es una **función de Python** (`logica/ventas_v2.py`, línea 247) que arma una
    lista de clientes a partir de las ventas (un registro por nombre, con el último teléfono y lugar);
  - **hoy ninguna pantalla ni prueba la usa**: es código sin uso;
  - **hoy no hay autocompletar** en el formulario de venta.
- **Categorías de gasto propias:** hoy **no hay tabla**. Se guardan en el parámetro `CATEGORIAS_GASTO_EXTRA` (separadas por
  `|`), además de la lista fija del código.

### 4.2 Identificadores (estructura única)
- **Se conservan las claves actuales**, de texto: `id_lote`, `id_venta`, `id_baja`, `id_mov`, `id_registro`, `id_control`,
  `id_sanidad`, `id_pago`, `id_gasto`, `id_ingreso`, `id_conv`, `id_mensaje`… con todos sus valores históricos.
- **Filas nuevas:** el mismo formato de hoy:
  - **R3:** `PREFIJO-aammdd-hhmmss-<12 hex>`;
  - **lotes:** `generar_id_lote`.
  - La web y Android lo generan; Android también **sin conexión**.
- **No se agrega ningún `id uuid` a las tablas** ni se cambian las claves primarias.
- Las facturas siguen con su secuencia en la base (v8).
- Los usuarios siguen identificados por el UUID de Supabase Auth (`perfiles.id`, `created_by`), como hoy.
- `id_operacion` **no es un identificador de fila**: es el código de idempotencia de una **operación**. Está **propuesto**
  (CB-1, pendiente). Ver el §4.3.

### 4.3 Objetos PROPUESTOS (ninguno aprobado)
| Objeto | Para qué | Depende de |
|---|---|---|
| Columna `id_operacion` en las tablas de negocio + tabla `operaciones` | Evitar duplicados al reintentar (indispensable para el modo offline) | **CB-1** |
| Tabla `auditoria` (inmutable) | Registrar quién hizo qué y cuándo, con su resultado | **CB-11** |
| Columnas `updated_by` / `updated_at` | Saber quién modificó por última vez | **CB-11** |
| Tabla `clientes` (con la carga de los nombres actuales si D1 = sí) | Ficha de cliente, autocompletar (**propuesto**: hoy no existe) y deudas por cliente | **D9 / CB-4** |
| Tablas `dispositivos` y `notificaciones` | Push en Android y campana | **CB-5 / D6** |
| Tabla `config_app` (versión mínima, modo mantenimiento) | Impedir escribir con apps viejas | **CB-12** |
| Funciones `exigir_usuario_activo()` / `exigir_rol()` y RPC por acción | Las mismas reglas de hoy, aplicadas en la base | Técnico (sin cambio de comportamiento); se aprueba con el plan (P-01) |
| Funciones de cálculo en SQL (`kpis_lote`…) | Una sola fórmula para todo | **D3** |

El detalle técnico está en el documento 14 §B.

## 5. Lotes

- **Crear:**
  - campos: fecha de ingreso, aves iniciales (> 0), genética (catálogo: Cobb 500, Ross 308, Hubbard, Arbor Acres), días
    objetivo (por defecto 45), costo total de pollitos y proveedor;
  - **peso de llegada (día 0)**: opcional, en g o lb. Si se da, se guarda en el control de peso **en la misma operación**.
- **Edad del lote** = días desde el ingreso + `EDAD_INGRESO_DIAS`. La **etapa** sale de la edad, con los mismos cortes que
  la app actual.
- **Fecha de sacrificio estimada** = ingreso + días objetivo.
- **Aves vivas** (las calcula la base) = iniciales − (filas de bajas + Σ mortalidad del registro diario) − Σ aves de ventas
  **Autorizadas**. **Nunca son negativas**: una operación que las haría negativas se rechaza ("Solo hay N aves vivas en el
  lote").
- **Editar:**
  - el admin, mientras el lote esté activo;
  - el operario, solo los que creó;
  - **no se pueden bajar las aves iniciales** por debajo de las que ya salieron.
- **Sin cierre ni reapertura automáticos** (ver §11).

## 6. Operación diaria

### 6.1 Registro diario
- Fecha, consumo de alimento (lb), tipo de alimento, agua, temperatura mínima y máxima, observación. El campo de
  mortalidad histórica es solo para datos migrados.
- **Análisis al guardar, igual que la app actual:**
  - consumo frente a la curva (con la desviación y sus límites `CONSUMO_DESV_*`);
  - amplitud térmica (`TEMP_AMPLITUD_*`);
  - mensaje "Vamos BIEN o ATENCIÓN o MAL", con qué revisar.

### 6.2 Control de peso
- Muestra de aves y peso total (g o lb) → peso promedio.
- **Peso de referencia** según la genética y la edad.
- **Desviación %** frente a la curva, con semáforo `PESO_DESV_*`.
- **GDP:** ganancia diaria desde el control anterior, o desde el ingreso, frente a la esperada.
- **Biomasa** = vivas × peso promedio, comparada con la anterior.
- **Proyección:** días para llegar a `PESO_OBJETIVO_LB`.
- Al editar bajas o fechas se **recalculan** los controles afectados (A3).

### 6.3 Bajas (mortalidad)
- Cantidad con contador − / + y **motivo en chips**:
  - Problemas respiratorios, Diarrea / digestivo;
  - Calor, Frío;
  - Amontonamiento / asfixia, Aplastamiento;
  - Deshidratación, Desnutrición;
  - Problema de patas, Infarto / ascitis, Malformación;
  - Accidente, Depredador, Otra causa.
- Fecha y observación. **Pesos individuales opcionales**, válidos entre 0 y 30 lb.
- Muestra: "Quedarán N vivos".
- **Análisis:** mortalidad % del lote frente al rango esperado (`MORT_*`), con bajas por motivo (gráfica) e historial.
- **Editar o borrar** recalcula los vivos, los acumulados y los controles de peso.

### 6.4 Pesaje pre-venta
- Peso ave por ave, con promedio, **outliers** (desviación > `OUTLIER_DESV_PCT`) y coeficiente de variación (uniformidad,
  `CV_*`).
- Se puede asociar a una venta: estima el peso vivo para calcular la **merma** y el **rendimiento**.

## 7. Alimento y bodega

- **Movimientos:**
  - **Compra** (a bodega o directa a un lote, A7): cantidad en lb, total en $ → costo unitario;
  - **Salida a lote** (entrega): cantidad en lb; costo = **promedio ponderado de bodega** de ese tipo en esa fecha;
  - **Ajuste:** positivo o negativo (pérdida o desperdicio).
- **Stock:**
  - no se puede entregar más de lo que hay;
  - la base lo valida **con bloqueo**, así que dos entregas simultáneas no pasan del stock.
- **Recálculo de costos** (cronológico, por tipo de alimento): toda compra, ajuste, edición o borrado con fecha pasada
  recalcula el costo de las entregas posteriores de los lotes **abiertos**.
  - **A8:** las entregas de lotes **cerrados** no cambian.
  - **Al reabrir**, el lote recibe su costo vigente. Si no hay compras que lo permitan calcular, queda en **costo 0**.
- **Cuánto darles hoy** (por lote):
  - g por pollo según la curva × vivos → lb totales y **bultos** (bulto = 100 lb, o el parámetro que se defina);
  - lo que falta hasta el sacrificio;
  - tabla diaria, con hoy resaltado.
- **Bodega:**
  - stock por tipo (lb) y días de alimento restantes (`ALIMENTO_DIAS_MIN`);
  - alerta de stock mínimo (`STOCK_MIN_LB`) y de desperdicio (`DESPERDICIO_ALERTA_PCT`).
- **Calculadora:** aves × días × curva → alimento necesario.
- **Tipos de alimento:** Preinicial, Inicial, Crecimiento, Engorde y Finalizador.

## 8. Parámetros (editables por el admin, con valores iniciales de la app actual)

- **Producción:**
  - `RENDIMIENTO_PCT` (rendimiento canal), `PRECIO_LB_DEFAULT`, `EDAD_INGRESO_DIAS`;
  - `OUTLIER_DESV_PCT`, `PESO_OBJETIVO_LB`.
- **Dinero:**
  - `CAPITAL_MINIMO`, `RUNWAY_MESES_MIN`;
  - `GANANCIA_MIN_PCT` y `GANANCIA_MAX_PCT` (para el precio recomendado).
- **Alimento:** `ALIMENTO_DIAS_MIN`, `STOCK_MIN_LB`, `DESPERDICIO_ALERTA_PCT`.
- **Ambiente:** `TEMP_AMPLITUD_VERDE` / `_ROJO`, `DENS_MIN`, `DENS_MAX`.
- **Semáforos** (cada uno con su par `_VERDE` / `_ROJO`): VIAB, MORT, ICA, GDP, IEP, CV, COSTOLB, MARGENLB, RENT, COSTOAVE,
  PCTALI, PE, ROI, MERMA, PESO_DESV y CONSUMO_DESV.
- **Curva de referencia:** peso y consumo por día y genética. Editable, e importable desde Excel.

## 9. Sanidad

- **Tipos de evento:** Tratamiento, Vacuna, Vitamina, Desinfección y Otro.
- **Campos:** producto, principio activo, dosis + unidad, vía, aves tratadas, duración en días, **días de retiro** → fecha de
  fin de retiro, costo y responsable.
- **Compra repartida:** un producto comprado para varios lotes reparte su costo entre ellos, en proporción a las aves o en
  partes iguales. El reparto debe **sumar exacto**.
- **Retiro activo → no se puede autorizar ninguna venta** de ese lote hasta la fecha de fin de retiro.
- **Calendario** de tratamientos. Se puede **anular** (queda en el historial) o borrar (admin).
- El costo cuenta en el costo del lote y en los KPIs.

## 10. Ventas, encargos y cobros

- **Nueva venta:**
  - cliente (texto libre, por defecto "Consumidor final"; el autocompletar es una **propuesta**, D9), teléfono y lugar;
  - producto (pollo, menudencia u otros);
  - aves;
  - **pesos**: uno por ave o total, en lb o g;
  - unidad de cobro (lb, kg o unidad) y precio;
  - forma de pago (Efectivo, Transferencia o Crédito);
  - abono, entregado (sí / no) y observación.
  - **Total** = peso cobrado × precio. La prueba obligatoria: pesos de 6 y 9 lb → 15 lb, y el total exacto.
- **Encargo:** una venta futura (es_encargo), sin descontar aves hasta que se autoriza.
- **Estados:** Progreso → **Autorizada** (solo admin) → o **Anulada** (solo admin, con motivo; se desmarcan sus
  pesajes).
- **Autorizar:**
  - valida aves vivas suficientes, en la base con bloqueo, y sin retiro activo;
  - calcula la **merma** (peso vivo estimado frente a peso pesado) y el **rendimiento**;
  - actualiza `PRECIO_LB_DEFAULT` y `RENDIMIENTO_PCT` igual que la app actual;
  - **descuenta las aves vivas**.
- **Pagos:**
  - Efectivo y Transferencia → pagada;
  - Crédito → deuda;
  - abonos parciales hasta saldar;
  - estado de pago: Debe / Pagada.
- **Entregar:** marca la venta como entregada (el operario, solo las suyas; nunca una anulada).
- **Factura:** número automático, único y consecutivo, asignado por la base. Si una operación falla después de pedir el
  número, ese número se salta; esto está aceptado.
- **Filtros:** Todas, Encargos, Deben y Pagadas, más la búsqueda por nombre o teléfono.
- **Precio recomendado** (admin): costo por lb × (1 + ganancia mínima o máxima).
- **Merma del lote:** solo con ventas autorizadas que tengan pesaje pre-venta.

## 11. Cierre y reapertura de lotes (A2 + A8)

**Cerrar** (solo admin, a mano). La pantalla muestra una **lista de comprobación**.

**Bloquea el cierre:**
- aves vivas > 0, lo que también rechaza la base;
- ventas sin autorizar (en progreso o encargos pendientes);
- no confirmar "Revisé que todos los gastos del lote estén registrados";
- costo de pollitos en $0 sin motivo permitido (**Donación, Reposición del proveedor o Producción propia**);
- alimento entregado en $0 sin motivo permitido (**Donación, Producción propia o Sobrante de otro lote**).

**Solo advierte, sin bloquear:** gastos pendientes de pago.

**Al cerrar:**
- estado = Cerrado y fecha de cierre (por defecto, la última venta autorizada o hoy);
- **foto** en `lotes_cerrados`, con todos los KPIs, las confirmaciones y los motivos, quién y cuándo.

**Lote cerrado:**
- nada operativo cambia: bajas, ventas, alimento, gastos, sanidad, pesos;
- **sí se permiten los cobros**;
- su costo de alimento y sus KPIs **quedan congelados** (A8).

**Cambiar la fecha de cierre** (admin): regenera la foto y conserva quién y cuándo se confirmó.

**Reabrir** (admin):
- estado = Activo y se borra la foto;
- los costos de alimento del lote se recalculan con lo vigente (sin compras = 0);
- al volver a cerrar se valida todo de nuevo.

## 12. Gastos, ingresos, capital y Kárdex (solo admin)

- **Gastos:**
  - **categorías en chips**: Mano de obra, Energía eléctrica, Agua, Gas / Calefacción, Cama / Viruta, Transporte,
    Mantenimiento, Otros, más las que agregue el admin;
  - cantidad × precio unitario o total; unidad (lb, kg, g, bultos, frasco, unidad…); etapa; estado Pagado / Pendiente;
  - **"Guardar y otro"**;
  - **gasto de granja** repartido entre los lotes activos (reparto exacto);
  - stock de insumos (Bodega) a partir de los gastos con cantidad.
- **Ingresos extra:** menudencia, gallinaza y otros, por lote; cuentan en la caja y en los KPIs.
- **Capital:** Aporte de capital, Retiro Dueño, Devolución Dueño, Préstamo recibido, Pago de préstamo e Ingreso extra.
- **Kárdex (caja):**
  - entradas (ventas cobradas, ingresos, aportes, préstamos);
  - salidas (gastos pagados, compras, retiros, pagos de préstamo);
  - **saldo**, con alerta si es menor que `CAPITAL_MINIMO`;
  - **meses de autonomía (runway)** frente a `RUNWAY_MESES_MIN`.

## 13. KPIs, score y "¿Cómo va el lote?"

Cada KPI tiene: valor, unidad, **semáforo** (con sus parámetros `_VERDE` / `_ROJO`), explicación en lenguaje simple ("¿Qué
significa?") y la acción sugerida. **Las fórmulas exactas se copian de `logica/kpis.py`**, y la equivalencia es obligatoria.

| # | KPI (nombre en la app) | Qué mide (en simple) | Operario |
|---|---|---|---|
| 1 | **Viabilidad %** | Cerrado: aves vendidas / iniciales · Activo: (iniciales − mortalidad) / iniciales | Sí |
| 2 | **Mortalidad %** | Aves muertas / iniciales | Sí |
| 3 | **Alimento por libra de pollo (ICA)** | Alimento entregado / lb producidas | Sí |
| 4 | **Engorde por día (GDP, lb/día)** | (peso final − peso inicial) / días; si es negativo → rojo con aviso | Sí |
| 5 | **Nota de eficiencia (IEP)** | Viabilidad × peso en kg × 100 / (edad × ICA) | Sí |
| 6 | **Qué tan parejos (CV %)** | Desviación muestral / promedio del pesaje individual, sin outliers, n ≥ 2 | Sí |
| 7 | **Libras de pollo en pie (biomasa)** | Activo: vivas × último peso · Cerrado: lb vivas vendidas; semáforo por tendencia | Sí |
| 8 | **Densidad (aves/m²)** | Aves iniciales / área; verde entre `DENS_MIN` y `DENS_MAX`, rojo por encima de MAX + 2 | Sí |
| 9 | **Costo por libra producida** | Costo total / lb producidas | No |
| 10 | **Margen por libra** | (ingreso − costo) / lb cliente | No |
| 11 | **Rentabilidad %** | Margen / costo total | No |
| 12 | **Costo por ave** | Costo total / base de aves | No |
| 13 | **% del alimento sobre el costo** | Costo de alimento / costo total | No |
| 14 | **Costo de alimento por libra** | Costo de alimento / lb producidas | No |
| 15 | **Punto de equilibrio %** | Aves que hay que vender para cubrir el costo / aves disponibles | No |
| 16 | **Precio mínimo de venta ($/lb)** | Costo total / lb vendibles; semáforo según cuánto lo supera el precio promedio | No |
| 17 | **Dólares recuperados por cada dólar (ROI, "x")** | Ingreso / costo total | No |
| 18 | **Merma de peso % (ayuno / transporte)** | (peso vivo estimado − peso cliente) / peso vivo estimado, en ventas con pesaje | Sí |

> **Corregido el 2026-11-25:** la versión anterior incluía "Desviación de peso" y "Desviación de consumo", que **no** son KPIs,
> y omitía los KPIs 14 y 16. Fuente: `logica/kpis.py` (`calc_kpis`, `indicadores`). El operario no ve los KPIs 9–17.
> **Lote activo sin ventas:** los KPIs 5, 9, 10, 11, 12, 15 y 17 se muestran en "info" y los 10, 11, 15 y 17 quedan sin
> valor. **Las fórmulas exactas son las del código**, y se prueban con el golden master (ver `granja-erp/03-MATRIZ-EQUIVALENCIA.md`).

- **Score del lote:** pesos RENT 25, ICA 20, VIAB 15, COSTO_LB 15, MARGEN_LB 10, PESO 10 y PCT_ALI 5. Niveles: Excelente (≥ 85),
  Bueno (≥ 70), Regular (≥ 55), Deficiente (≥ 40) y Malo, con sus textos. También el **mérito** y el **veredicto** (`calc_merito`,
  `veredicto`).
- **"¿Cómo va el lote?":** un resumen en frases: lo bueno, lo que preocupa y qué hacer. Cada punto enlaza a su pantalla.
- **Comparativo de lotes:** tabla y gráfica de KPIs por lote (los cerrados, desde su foto).
- **Conversión semanal:** semanas 1–12, con alimento, aves y peso inicial y final, más la conversión de cada semana.

## 14. Reportes (PDF y Excel, para compartir)

| Reporte | Contenido | Operario |
|---|---|---|
| Resumen del lote | Datos, vivos, KPIs, gráficas y score | Sin dinero |
| Ventas | Por fecha y cliente; **deuda por cliente** | — |
| Gastos | Por categoría y etapa | — |
| Ingresos | Por tipo | — |
| Mortalidad | Por día y motivo | Sí |
| Conversión | Semanal y del lote | Sí |
| Tratamientos | Calendario y retiros | Sí (sin costo) |
| Cierre de lote | La foto completa del cierre | — |
| Copia de seguridad | Excel con todas las tablas | — (solo admin) |

## 15. Avisos y notificaciones
**Avisos ACTUALES (se conservan):** los 8 tipos de `logica/control_v2.avisos`:
- `sacrificio`, `tratamientos`, `pesaje`, `mortalidad`, `entregas`, `cobros` (solo admin), `consejos` y `alimento`;
- las preferencias de cada usuario están en `avisos_config`.

Los umbrales y las condiciones exactos son los del código; se prueban con el golden master (03 AVI-01).

**Qué recibe cada rol, cuándo se genera y cómo llega:** documento 13.

**PROPUESTO (no aprobado):**
- push en Android (CB-5 / D6);
- aviso de "registros sin enviar" (CB-6);
- horas de silencio.

Cualquier **tipo de aviso nuevo** (por ejemplo, "lote listo para cerrar" o "caja baja") **no existe hoy**: para agregarlo
hace falta tu aprobación, y después se registra en la matriz 03.

## 16. Guías y ayuda (textos propios)

- **Guía de manejo por etapas** (abre en la etapa actual del lote): temperatura, ventilación, agua, alimento y densidad.
- **Enfermedades comunes:** síntomas, prevención y cuándo llamar al veterinario. Es informativa y no reemplaza al
  veterinario.
- **"¿Qué significa?"** en cada KPI.
- **Ayuda sin internet:** los textos van incluidos en la app.

## 17. Mensajes internos

Enviar a un usuario o a todos, marcar como leído, guardar o borrar (de la propia bandeja). Un usuario desactivado no envía
ni modifica nada.

## 18. Criterios de aceptación globales (para dar el proyecto por terminado)

1. **Integridad:** las aves nunca son negativas; no hay operaciones a medias, duplicados al reintentar ni facturas
   repetidas. Probado con pgTAP y con carga de 20 y 40 usuarios.
2. **Permisos:** la matriz §2 está 100 % probada en la base. El operario no recibe ningún dato de dinero. Un usuario
   desactivado no escribe nada.
3. **Negocio:** los KPIs, costos, caja y cierre son idénticos a la app actual en el conjunto de referencia, y las reglas
   A2 y A8 están probadas.
4. **Sin internet** (si se aprueban CB-6 / D4): los registros del galpón se guardan y se envían una sola vez, y ninguno se pierde en silencio.
5. **Accesibilidad:** la checklist del PLAN §5 está completa, con TalkBack, letra al 200 % y alto contraste.
6. **Rendimiento medido:** lote < 1,5 s, guardar < 1 s, APK < 40 MB.
7. **Seguridad:** no hay secretos en la APK, el Security Advisor está en 0 críticos y la checklist MASVS está revisada.
8. **Datos:** la base nueva pasa las validaciones del 05 §8. Si se carga el historial (D1), los conteos y los KPIs de
   origen y destino son idénticos.
9. **Repositorio limpio:** solo código, migraciones, pruebas y los 3 documentos vigentes.
