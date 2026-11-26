# 03 — Matriz de equivalencia funcional

> **AVISO (2026-11-25):** el plan de trabajo vigente es **`PLAN-MVP.md`** (versión simplificada: una app web PWA, Supabase, TypeScript, sin offline ni push). Este documento queda como **referencia** de reglas, KPIs y pantallas; no hay que cumplirlo completo.

**Paquete `granja-erp` · Revisión 4 · 2026-11-25** · Enfoque: **proyecto nuevo desde cero** (documento 16) · Estado: **propuesta para aprobación** · Referencia de reglas: `granja-pollos-web` `main` = `0765e96`.

- **Objetivo:** demostrar que **ninguna funcionalidad, regla o cálculo** del sistema actual se pierde.
- **Fuente:** el código de `granja-pollos-web` en `main` = `0765e96`. Cada fila cita el archivo o la función de origen.
- **Proyecto nuevo (16):** la columna "Fuente" es la **referencia** de la regla que el sistema nuevo debe cumplir; no es
  código que se migre. "Destino" es la implementación nueva.

**Columnas:**
- **Fuente:** dónde vive hoy.
- **Destino:** RPC o función SQL nueva (`B`) o lógica de presentación compartida (`P`, `packages/dominio`).
- **Prueba:**
  - **G** = golden master (salida idéntica a Python);
  - **T** = pgTAP (reglas y permisos en la base);
  - **E** = recorrido e2e (Playwright en la web y Maestro en Android);
  - **C** = concurrencia o carga;
  - **O** = sin conexión (modo avión).
- **Web / And:** estado en cada plataforma: ⬜ pendiente · 🟨 en curso · ✅ verificado.

**Regla de cierre:**
- una fila está ✅ solo si su prueba pasa **en las dos plataformas** (o en la base, si es una regla de la base);
- el proyecto termina con **100 % de filas ✅**;
- cualquier cambio de fórmula, permiso o comportamiento se registra en `07` y exige aprobación.

---

## AUTH — Acceso y usuarios
| ID | Funcionalidad / regla | Fuente | Destino | Prueba | Web | And |
|---|---|---|---|---|---|---|
| AUTH-01 | Login con correo y contraseña (Supabase Auth) | `datos/auth.py` | Auth + B | E | ⬜ | ⬜ |
| AUTH-02 | Rechazar un perfil ausente, ilegible, desactivado o con rol inválido, y cerrar la sesión | `auth.py` (`64ebf3e`) | B `exigir_usuario_activo` + P | T E | ⬜ | ⬜ |
| AUTH-03 | Cambio de contraseña obligatorio en el primer ingreso | `auth.py` / `usuarios.py` | Auth `app_metadata` + Edge | E | ⬜ | ⬜ |
| AUTH-04 | El admin crea un usuario: nombre, rol, correo y contraseña temporal, sin validar el correo | `paginas/usuarios.py` | Edge `admin-usuarios` | T E | ⬜ | ⬜ |
| AUTH-05 | El admin edita el nombre y el rol; el cambio de rol se aplica al momento | `usuarios.py`, `app.py` | Edge + B | T E | ⬜ | ⬜ |
| AUTH-06 | Desactivar o reactivar una cuenta; una sesión abierta se corta en la siguiente acción | `usuarios.py`, `0765e96` | Edge (revoca) + B | T E | ⬜ | ⬜ |
| AUTH-07 | Toda cuenta nueva nace como operario activo, sin admin automático por correo | `v3_seguridad`, `64ebf3e` | B trigger | T | ⬜ | ⬜ |
| AUTH-08 | Sin registro público | Panel Auth | Configuración de Auth | T | ⬜ | ⬜ |
| AUTH-09 | Sesión persistente y segura (hoy, cookie HMAC de 8 h) | `auth.py` | web: cookie httpOnly (`@supabase/ssr`); And: SecureStore | E | ⬜ | ⬜ |
| AUTH-10 | Usuario desactivado = no escribe en ninguna tabla, tampoco con su token | v10, `servicio.py` | B RLS + RPC | T | ⬜ | ⬜ |
| AUTH-11 | Cerrar sesión (y con pendientes offline en Android, ver 12 §7) | `auth.cerrar_sesion` | Auth + P | E | ⬜ | ⬜ |
| AUTH-12 | Cambio voluntario de contraseña (mínimo 8 con letras y números) | `auth.cambiar_contrasena` | Auth | E | ⬜ | ⬜ |
| AUTH-13 | Duración máxima de la sesión: 8 h absolutas desde el login | `auth._DURACION_SESION` | web: middleware; And: D16 | E | ⬜ | ⬜ |
| AUTH-14 | Restablecer la contraseña (lo hace el admin, con temporal + cambio obligatorio); no hay "olvidé mi contraseña" | `usuarios._restablecer_clave` | Edge | T E | ⬜ | ⬜ |

## LOTE — Lotes
| ID | Funcionalidad / regla | Fuente | Destino | Prueba | Web | And |
|---|---|---|---|---|---|---|
| LOTE-01 | Crear un lote (fecha, aves, genética, área, galpón, costo de pollitos, días objetivo) con id `generar_id_lote` | `operacion.generar_id_lote`, `lotes.py` | B `rpc_crear_lote` | G T E | ⬜ | ⬜ |
| LOTE-02 | Peso de llegada del día 0 en la misma transacción | `ejecutar_varios` (A5) | B | T E | ⬜ | ⬜ |
| LOTE-03 | Dos lotes iguales a la vez → rechazo claro (clave única) | R3 | B | T C | ⬜ | ⬜ |
| LOTE-04 | Editar un lote (admin, o el operario autor si está activo); no bajar las aves iniciales por debajo de las ya salidas | v9, `servicio.py` | B `rpc_editar_lote` | T | ⬜ | ⬜ |
| LOTE-05 | Aves vivas = iniciales − (bajas + mortalidad del registro diario) − vendidas autorizadas; nunca negativas | `modelo.recalc_lote`, v9 | B trigger v9 | G T C | ⬜ | ⬜ |
| LOTE-06 | Edad = días + `EDAD_INGRESO_DIAS`; en un lote cerrado, hasta la fecha de cierre | `base.edad_lote`, `kpis.calc_kpis` | B/P | G | ⬜ | ⬜ |
| LOTE-07 | Etapa por día (`etapa_de_dia`, `etapas`) y estado del lote | `alimentacion.py` | P | G | ⬜ | ⬜ |
| LOTE-08 | Tarjeta: día X/N, vivos, bajas, hoy deben comer, último peso frente al esperado, esperado hoy, esperado al sacrificio, fecha de sacrificio | `paginas/inicio.py`, `modelo.ultimo_peso` | B vista + P | G E | ⬜ | ⬜ |
| LOTE-09 | Listar Activos y Finalizados; selector de lote | `lotes.py`, `inicio.py` | B | E | ⬜ | ⬜ |
| LOTE-10 | Balance general (solo admin): ingresos, gastos y resultado de los lotes activos | `inicio.py`, `dashboard.py` | B `dashboard()` | G E | ⬜ | ⬜ |
| LOTE-11 | Aves vivas **en una fecha dada** (biomasa e historial) y datos de vivas | `modelo.aves_vivas_en`, `datos_vivas`, `vivas_con_datos`, `mortalidad_lote` | B | G | ⬜ | ⬜ |
| LOTE-12 | Datos de la tarjeta: día X de N, etapa, sacrificio, vivos, bajas, vendidos | `alimentacion.estado_lote`, `modelo.lote_obj`, `listar_lotes` | B/P | G | ⬜ | ⬜ |
| LOTE-13 | Días de engorde entre fechas | `base.dias_engorde` | P | G | ⬜ | ⬜ |
| LOTE-14 | Recordar el lote elegido al moverse entre pantallas | `servicio.lote_actual` | P | E | ⬜ | ⬜ |

## DIA — Operación diaria
| ID | Funcionalidad / regla | Fuente | Destino | Prueba | Web | And |
|---|---|---|---|---|---|---|
| DIA-01 | Registro diario: consumo, tipo de alimento, agua, temperatura mínima y máxima, observación | `api_diario_guardar` | B `rpc_registro_diario` | G T E O | ⬜ | ⬜ |
| DIA-02 | Análisis diario: consumo frente a la curva, amplitud térmica, semáforo y texto | `_analisis_diario` | B/P | G | ⬜ | ⬜ |
| DIA-03 | Bajas con peso por ave (0–30 lb, en lb o g); cantidad = número de pesos | `api_bajas_guardar` | B `rpc_bajas` | G T E O | ⬜ | ⬜ |
| DIA-04 | Bajas con **motivo** (14 motivos) y contador | `api_bajas_guardar_v2`, `control_mortalidad.py` | B `rpc_bajas` | G T E O | ⬜ | ⬜ |
| DIA-05 | "Solo hay N aves vivas" (la app y la base) | `api_bajas_guardar`, v9 | B | T C | ⬜ | ⬜ |
| DIA-06 | Análisis de bajas y resumen de mortalidad (por motivo, historial) | `_analisis_bajas`, `mortalidad_resumen` | B/P | G E | ⬜ | ⬜ |
| DIA-07 | Editar o borrar bajas recalcula los vivos, los acumulados y los **controles de peso** posteriores (A3) | `recalcular_controles_peso` | B | G T | ⬜ | ⬜ |
| DIA-08 | Control de peso: muestra, peso total, promedio, referencia, desviación, GDP, biomasa, proyección y semáforos | `api_control_peso_guardar`, `_analisis_peso` | B `rpc_control_peso` | G T E O | ⬜ | ⬜ |
| DIA-09 | Pesaje pre-venta ave por ave, outliers (`OUTLIER_DESV_PCT`), resumen y pendientes | `api_pesaje_agregar`, `pesaje_resumen`, `pesaje_pend` | B `rpc_pesaje` | G T E O | ⬜ | ⬜ |
| DIA-10 | Marcar y desmarcar los pesajes asociados a una venta | `marcar_pesajes`, `desmarcar_pesajes` | B | G T | ⬜ | ⬜ |
| DIA-11 | Pérdida económica por mortalidad (solo admin) | `perdidas.perdida_mortalidad` | B | G | ⬜ | ⬜ |
| DIA-12 | **Propuesta (CB-6 + CB-1, alcance D4):** registros sin conexión; se envían una sola vez y los rechazos quedan en "Requiere revisión" | (no existe hoy; lo pidió Alexis) | And: cola + B idempotencia | O C | n/a | ⬜ |

## ALI — Alimento y bodega
| ID | Funcionalidad / regla | Fuente | Destino | Prueba | Web | And |
|---|---|---|---|---|---|---|
| ALI-01 | Movimientos: Compra (a bodega o directa al lote), Salida a lote, Ajuste (+/−) | `api_alimento_guardar` | B `rpc_mov_alimento` | G T E | ⬜ | ⬜ |
| ALI-02 | Validar el stock con la fecha de corte; ajuste negativo ≤ inventario | `_validar_movimiento`, `validar_entrega`, `inventario` | B (con bloqueo por tipo) | G T C | ⬜ | ⬜ |
| ALI-03 | Costo de la entrega = promedio ponderado del tipo (o global si no hay compras del tipo) | `costo_prom_alimento` | B | G | ⬜ | ⬜ |
| ALI-04 | Recálculo cronológico (fecha + orden de fila) al registrar, editar o borrar con fecha pasada | `recalcular_costos_alimento` | B `recalcular_costos` | G T | ⬜ | ⬜ |
| ALI-05 | **A7:** `es_entrega_lote` (salida o compra directa al lote) en costo, KPIs, conversión y galpón | `alimento.es_entrega_lote` | B | G | ⬜ | ⬜ |
| ALI-06 | **A8:** las entregas de lotes cerrados no cambian de costo | `servicio._sin_lotes_cerrados` | B | G T | ⬜ | ⬜ |
| ALI-07 | Cambiar el tipo de alimento de un movimiento revalida y recalcula los dos tipos | `api_alimento_guardar` (`previo`) | B | G T | ⬜ | ⬜ |
| ALI-08 | Resumen de alimento: inventario por tipo, eventos, alertas de stock mínimo y días restantes | `alimento_resumen`, `eventos_inventario_alimento` | B/P | G E | ⬜ | ⬜ |
| ALI-09 | Plan de alimento: cuánto darles hoy (g/pollo, lb, bultos), restante y tabla diaria | `plan_alimento`, `control_alimentacion.py` | B/P | G E O | ⬜ | ⬜ |
| ALI-10 | Calculadora de alimento y espacio, por lote o libre | `calculadora`, `calculadora_restante`, `menu_calculadora.py` | P | G E O | ⬜ | ⬜ |
| ALI-11 | Conversión esperada por semana, conversión semanal manual y **automática** | `conversion_esperada_semana`, `api_conversion_guardar`, `conversion_semanal`, `conversion_automatica` | B/P | G T E | ⬜ | ⬜ |
| ALI-12 | El operario no ve costos de alimento (vista `v_mov_alimento_op`) | v2/v3, CONTRATO | B vista | T | ⬜ | ⬜ |
| ALI-13 | Bodega de insumos (stock a partir de los gastos con cantidad) | `ventas_v2.bodega_insumos` | B | G E | ⬜ | ⬜ |

## SAN — Sanidad
| ID | Funcionalidad / regla | Fuente | Destino | Prueba | Web | And |
|---|---|---|---|---|---|---|
| SAN-01 | Registrar un evento (tratamiento, vacuna, vitamina, desinfección, otro) con dosis, unidad, vía, aves, retiro y costo | `api_sanidad_guardar`, `api_tratamiento_guardar` | B `rpc_sanidad` | G T E O | ⬜ | ⬜ |
| SAN-02 | Fecha de fin de retiro; **retiro activo bloquea autorizar ventas** | `retiro_activo`, `assert_sin_retiro` | B | G T | ⬜ | ⬜ |
| SAN-03 | Compra repartida entre lotes (suma exacta) | `api_sanidad_reparto_guardar` | B `rpc_sanidad_reparto` | G T | ⬜ | ⬜ |
| SAN-04 | Anular (queda en el historial) y borrar (admin) | `api_sanidad_anular`, `api_sanidad_borrar` | B | T E | ⬜ | ⬜ |
| SAN-05 | Calendario, tratamientos del día y días con tratamiento | `tratamientos_del_dia`, `dias_con_tratamiento` | B/P | G E | ⬜ | ⬜ |
| SAN-06 | Costo de sanidad en el costo del lote y en los KPIs; el operario no ve el costo | `kpis`, vista `v_sanidad_op` | B | G T | ⬜ | ⬜ |

## VEN — Ventas, encargos y cobros
| ID | Funcionalidad / regla | Fuente | Destino | Prueba | Web | And |
|---|---|---|---|---|---|---|
| VEN-01 | Nueva venta: cliente, teléfono, lugar, producto, aves, pesos (por ave o total, lb o g), unidad de cobro (lb, kg o unidad), precio, forma de pago, abono, entregado y observación | `api_venta_guardar_v2`, `_campos_v2` | B `rpc_venta` | G T E | ⬜ | ⬜ |
| VEN-02 | Total = peso × precio, con la conversión de la unidad de cobro (pesos de 6 y 9 → 15 lb) | `peso_total_lb`, `precio_por_lb`, `precio_por_ave` | B/P | G T | ⬜ | ⬜ |
| VEN-03 | Efectivo y transferencia = pagada (venta + pago); crédito = deuda | `api_venta_guardar_v2` | B | G T | ⬜ | ⬜ |
| VEN-04 | Encargos (venta futura) | `api_encargo_guardar` | B `rpc_encargo` | G T E | ⬜ | ⬜ |
| VEN-05 | Estados Progreso → Autorizada → Anulada; solo el admin autoriza, anula y cambia el estado | `api_venta_autorizar`, `api_venta_anular`, `api_venta_cambiar_estado` | B | T E | ⬜ | ⬜ |
| VEN-06 | Autorizar valida aves vivas (con bloqueo) y retiro; calcula merma, rendimiento y peso vivo estimado | `api_venta_autorizar`, `estimar_peso_vivo`, `merma_real` | B `rpc_autorizar_venta` | G T C | ⬜ | ⬜ |
| VEN-07 | **Efecto secundario de autorizar:** actualiza `PRECIO_LB_DEFAULT` y (si el pesaje es real y el rendimiento está entre 0 y 150) `RENDIMIENTO_PCT` | `api_venta_autorizar` | B | G T | ⬜ | ⬜ |
| VEN-08 | Anular: motivo en la observación, desmarcar los pesajes y devolver las aves si estaba autorizada | `api_venta_anular` | B | G T | ⬜ | ⬜ |
| VEN-09 | Entregar: el operario solo las suyas; nadie entrega una anulada | `api_entregar`, `verificar_ventas` | B | T E | ⬜ | ⬜ |
| VEN-10 | Borrar: el operario solo las suyas en Progreso o Encargo; el admin, si no está autorizada | `api_venta_borrar`, `verificar_permiso` | B | T E | ⬜ | ⬜ |
| VEN-11 | Pagos y abonos, marcar pagada o pendiente, cobro (saldo) | `api_pagar`, `api_venta_marcar_pagada`, `api_venta_marcar_pendiente`, `cobro` | B `rpc_pago` | G T E | ⬜ | ⬜ |
| VEN-12 | **Cobros permitidos en un lote cerrado**; ninguna otra modificación de ventas en un lote cerrado | v9, F2-2 | B | T | ⬜ | ⬜ |
| VEN-13 | Factura automática única (secuencia; los huecos están aceptados) | v8 | B | T C | ⬜ | ⬜ |
| VEN-14 | Cliente en **texto libre** (por defecto "Consumidor final"), con teléfono y lugar; **hoy no hay autocompletar ni tabla de clientes** (`ventas_v2.clientes` es una función Python sin uso; la tabla y el autocompletar son una propuesta, D9); filtros Todas, Encargos, Deben y Pagadas, búsqueda | `clientes`, `ventas_lote`, `lote_ventas.py` | B/P | E | ⬜ | ⬜ |
| VEN-15 | Merma por venta y del lote; "sin pesaje pre-venta no hay merma" | `merma.calcular_merma`, `merma_de_venta`, `mermas_lote`, `resumen_merma_venta` | B | G E | ⬜ | ⬜ |
| VEN-16 | Precio recomendado (mínimo y máximo, con las ganancias de los parámetros) | `kpis` (`precioRecMin`, `precioRecMax`) | B | G | ⬜ | ⬜ |
| VEN-17 | El operario no ve montos, merma ni rendimiento | CONTRATO, `servicio.py` | B vista | T E | ⬜ | ⬜ |
| VEN-18 | Contexto de venta (datos para el formulario) | `api_venta_contexto` | B/P | G | ⬜ | ⬜ |

## FIN — Gastos, ingresos, capital y Kárdex
| ID | Funcionalidad / regla | Fuente | Destino | Prueba | Web | And |
|---|---|---|---|---|---|---|
| FIN-01 | Gasto de lote: categoría, cantidad × precio o total, unidad, etapa, estado, "guardar y otro" | `api_gasto_guardar_v2`, `_gasto` | B `rpc_gasto` | G T E | ⬜ | ⬜ |
| FIN-02 | Gasto de granja repartido entre los lotes activos (suma exacta) | `repartir_gasto_granja`, `api_gasto_granja_guardar` | B `rpc_gasto_granja` | G T | ⬜ | ⬜ |
| FIN-03 | Editar y borrar gastos | `api_gasto_editar`, `api_gasto_borrar` | B | T E | ⬜ | ⬜ |
| FIN-04 | Categorías de gasto: lista fija + categorías propias guardadas **en el parámetro `CATEGORIAS_GASTO_EXTRA`** (separadas por `|`), sin duplicados | `api_categoria_gasto_guardar` | B (mismo almacenamiento) | T E | ⬜ | ⬜ |
| FIN-05 | Ingresos extra por lote: crear, editar, borrar | `api_ingreso_*`, `ingresos_lote` | B `rpc_ingreso` | G T E | ⬜ | ⬜ |
| FIN-06 | Capital: los 6 tipos y la normalización de tipos heredados | `api_capital_guardar`, `normalizar_tipo_capital_` | B `rpc_capital` | G T E | ⬜ | ⬜ |
| FIN-07 | Movimientos de caja, capital (saldo, autonomía, alertas) | `movimientos_caja`, `calcular_capital` | B | G E | ⬜ | ⬜ |
| FIN-08 | Kárdex anual y mensual | `kardex_anual`, `kardex.py` | B | G E | ⬜ | ⬜ |
| FIN-09 | Todo FIN es solo admin; el operario no recibe datos | CONTRATO, RLS | B | T | ⬜ | ⬜ |

## KPI — Indicadores (fórmulas exactas de `logica/kpis.py`)
| ID | Funcionalidad / regla | Fuente | Destino | Prueba | Web | And |
|---|---|---|---|---|---|---|
| KPI-01 | Viabilidad % (cerrado: vendidas / iniciales; activo: (iniciales − mortalidad) / iniciales) | `calc_kpis` | B `kpis_lote` | G | ⬜ | ⬜ |
| KPI-02 | Mortalidad % | `calc_kpis` | B | G | ⬜ | ⬜ |
| KPI-03 | Alimento por libra de pollo (ICA) = alimento entregado / lb producidas | `calc_kpis` | B | G | ⬜ | ⬜ |
| KPI-04 | Engorde por día (GDP, lb/día); negativo → rojo + aviso | `calc_kpis`, `indicadores` | B | G | ⬜ | ⬜ |
| KPI-05 | Nota de eficiencia (IEP) = viabilidad × peso en kg × 100 / (edad × ICA) | `calc_kpis` | B | G | ⬜ | ⬜ |
| KPI-06 | Qué tan parejos (CV %): sin outliers, n ≥ 2, desviación muestral | `calc_kpis` | B | G | ⬜ | ⬜ |
| KPI-07 | Libras de pollo en pie (biomasa) y su serie; semáforo por tendencia | `calc_kpis`, `indicadores` | B | G | ⬜ | ⬜ |
| KPI-08 | Densidad (aves/m², lb/m²); rojo si > `DENS_MAX` + 2 | `indicadores` | B | G | ⬜ | ⬜ |
| KPI-09 | Costo por libra producida | `calc_kpis` | B | G | ⬜ | ⬜ |
| KPI-10 | Margen por libra | `calc_kpis` | B | G | ⬜ | ⬜ |
| KPI-11 | Rentabilidad % | `calc_kpis` | B | G | ⬜ | ⬜ |
| KPI-12 | Costo por ave (base de aves específica) | `calc_kpis` | B | G | ⬜ | ⬜ |
| KPI-13 | % del alimento sobre el costo | `calc_kpis` | B | G | ⬜ | ⬜ |
| KPI-14 | Costo de alimento por libra | `calc_kpis` | B | G | ⬜ | ⬜ |
| KPI-15 | Punto de equilibrio (aves y %) | `calc_kpis` | B | G | ⬜ | ⬜ |
| KPI-16 | Precio mínimo de venta (semáforo según el margen sobre el promedio) | `calc_kpis`, `indicadores` | B | G | ⬜ | ⬜ |
| KPI-17 | Dólares recuperados por cada dólar (ROI, en "x") | `calc_kpis` | B | G | ⬜ | ⬜ |
| KPI-18 | Merma de peso % (ayuno / transporte) | `calc_kpis` | B | G | ⬜ | ⬜ |
| KPI-19 | Lote activo sin ventas: los KPIs 5, 9, 10, 11, 12, 15 y 17 en "info"; 10, 11, 15 y 17 sin valor | `indicadores` | B | G | ⬜ | ⬜ |
| KPI-20 | Sin dinero (operario): se omiten **exactamente** los KPIs 9–17 | `indicadores(incluir_dinero)` | B | G T | ⬜ | ⬜ |
| KPI-21 | Desglose de costos (pollitos, alimento, sanidad y categorías, con %) | `calc_kpis` | B | G E | ⬜ | ⬜ |
| KPI-22 | Score: pesos RENT 25, ICA 20, VIAB 15, COSTO_LB 15, MARGEN_LB 10, PESO 10, PCT_ALI 5; niveles Excelente ≥ 85 … Malo, con sus textos | `calc_score`, `base.SCORE_PESOS`, `NIVELES_SCORE` | B | G | ⬜ | ⬜ |
| KPI-23 | Mérito y veredicto del lote | `calc_merito`, `veredicto` | B | G | ⬜ | ⬜ |
| KPI-24 | `lbVendibles` (corrección del fallo del Apps Script; que no vuelva el NaN) | `calc_kpis` | B | G | ⬜ | ⬜ |
| KPI-25 | Comparativo de lotes y consolidado de la granja | `api_lotes_comparativo`, `api_consolidado_granja`, `informes.py` | B | G E | ⬜ | ⬜ |
| KPI-26 | "¿Cómo va el lote?" (seguimiento productivo y sanitario) | `seguimiento.seguimiento`, `como_va_lote.py` | B/P | G E | ⬜ | ⬜ |
| KPI-27 | Gráficas: peso frente a la curva, biomasa, mortalidad, conversión y costos; cada una con resumen en texto | `paginas/*` | P | E | ⬜ | ⬜ |
| KPI-28 | Panel (dashboard) con o sin dinero según el rol | `dashboard.dashboard` | B | G T E | ⬜ | ⬜ |

## CIE — Cierre y reapertura (A2 + A8)
| ID | Funcionalidad / regla | Fuente | Destino | Prueba | Web | And |
|---|---|---|---|---|---|---|
| CIE-01 | Validar el cierre: bloqueos (aves vivas, ventas sin autorizar, gastos sin confirmar, pollitos o alimento en $0 sin motivo) y advertencias (gastos pendientes) | `cierre.validar_cierre` | B `rpc_validar_cierre` | G T | ⬜ | ⬜ |
| CIE-02 | Motivos permitidos de $0: pollitos (Donación, Reposición del proveedor, Producción propia); alimento (Donación, Producción propia, Sobrante de otro lote) | `cierre.py`, v6 check | B | T | ⬜ | ⬜ |
| CIE-03 | Cerrar: foto en `lotes_cerrados` (KPIs, confirmaciones, quién y cuándo), en 1 transacción | `plan_cierre`, `fila_lote_cerrado`, `kpis_cerrado` | B `rpc_cerrar_lote` | G T | ⬜ | ⬜ |
| CIE-04 | Sin cierre ni reapertura automáticos | A2 | B | T | ⬜ | ⬜ |
| CIE-05 | La base no deja cerrar con aves vivas | v9 | B | T C | ⬜ | ⬜ |
| CIE-06 | Cambiar la fecha de cierre: regenera la foto y conserva quién, cuándo y las confirmaciones | `cambiar_fecha_cierre` | B | T | ⬜ | ⬜ |
| CIE-07 | Reabrir: lote Activo, se borra la foto y se recalcula el costo de alimento del lote (sin compras = 0) | `reabrir_lote`, A8 | B | G T | ⬜ | ⬜ |
| CIE-08 | Lote cerrado: sin cambios operativos (para todos, también la base); cobros sí | v9 | B | T | ⬜ | ⬜ |
| CIE-09 | Lote cerrado: conserva su costo y sus KPIs hasta reabrir | A8 | B | G T | ⬜ | ⬜ |
| CIE-10 | Solo el admin cierra, reabre y cambia la fecha | A2 | B | T E | ⬜ | ⬜ |

## REP — Reportes e informes
| ID | Funcionalidad / regla | Fuente | Destino | Prueba | Web | And |
|---|---|---|---|---|---|---|
| REP-01 | Reportes descargables del lote (PDF y Excel por tema) | `lote_reportes.py`, `_informe_html.py` | P (PDF y xlsx) | E | ⬜ | ⬜ |
| REP-02 | Informes productivos, comparación de lotes y consolidado | `informes.py` | B/P | G E | ⬜ | ⬜ |
| REP-03 | El operario solo genera reportes sin dinero | `incluir_dinero` | B | T E | ⬜ | ⬜ |
| REP-04 | Compartir (WhatsApp o correo) / descargar | (Streamlit: descarga) | P | E | ⬜ | ⬜ |
| REP-05 | Copia de seguridad descargable (admin) | `informes.py` (Excel) | Edge `exportar-respaldo` | E | ⬜ | ⬜ |

## AVI — Avisos y notificaciones
| ID | Funcionalidad / regla | Fuente | Destino | Prueba | Web | And |
|---|---|---|---|---|---|---|
| AVI-01 | Los 8 avisos actuales: sacrificio, tratamientos, pesaje, mortalidad, entregas, cobros, consejos, alimento (con o sin dinero según el rol) | `control_v2.avisos` | B `avisos(usuario)` | G T | ⬜ | ⬜ |
| AVI-02 | Preferencias por usuario (activar o desactivar cada aviso) | `menu_avisos.py`, `avisos_config` | B (v10) | T E | ⬜ | ⬜ |
| AVI-03 | Campana con contador en la app | `inicio.py` | P | E | ⬜ | ⬜ |
| AVI-04 | **Propuesta (CB-5 / D6):** push en Android con la app cerrada (con conexión y permiso) | (no existe hoy; lo pidió Alexis) | Edge `enviar-push` + pg_cron | E | n/a | ⬜ |
| AVI-05 | Consejo del día y guía por etapa | `guias.consejo_del_dia`, `etapa_guia` | P | G E O | ⬜ | ⬜ |

## MSJ — Mensajes internos
| ID | Funcionalidad / regla | Fuente | Destino | Prueba | Web | And |
|---|---|---|---|---|---|---|
| MSJ-01 | Enviar (como uno mismo), bandeja, no leídos | `mensajes.enviar`, `bandeja`, `no_leidos` | B `rpc_mensaje` | T E | ⬜ | ⬜ |
| MSJ-02 | Marcar leído, guardado o borrado (solo los recibidos) | `mensajes.marcar`, v4 | B | T E | ⬜ | ⬜ |
| MSJ-03 | Un usuario desactivado no envía ni marca | v10 | B | T | ⬜ | ⬜ |

## ADM — Administración, registros y auditoría
| ID | Funcionalidad / regla | Fuente | Destino | Prueba | Web | And |
|---|---|---|---|---|---|---|
| ADM-01 | Parámetros (los 50) editables por el admin, con validación | `parametros.py`, `cargar_parametros` | B `rpc_parametro` | T E | ⬜ | ⬜ |
| ADM-02 | Curva de referencia: consulta, edición y uso (interpolación `interp` y `curva_estandar`) | `parametros.py`, `base.interp` | B/P | G E | ⬜ | ⬜ |
| ADM-03 | Registros: consulta por tabla, **edición** y eliminación controlada, con permisos y recálculos (A3: bajas → controles; alimento → costos) | `paginas/registros.py` | B | T E | ⬜ | ⬜ |
| ADM-04 | **Propuesta (CB-11):** auditoría inmutable de todas las RPC (quién, qué y cuándo, resultado) | (no existe hoy; solo `created_by` / `created_at`) | B `auditoria` | T | ⬜ | ⬜ |
| ADM-05 | **Propuesta (CB-1):** idempotencia de todas las RPC (`id_operacion`) | (no existe hoy; riesgo pendiente de la auditoría) | B `operaciones` | T C O | ⬜ | ⬜ |
| ADM-06 | Ids con formato R3 (`PREFIJO-aammdd-hhmmss-<12 hex>`) y lote `generar_id_lote` | `base.gen_id` | P + B | G T | ⬜ | ⬜ |
| ADM-07 | **Modo demostración** con datos de ejemplo (entrar como admin u operario sin base) | `servicio.modo_demo`, `datos/demo.py`, `demo.bat` | P (solo dev/pruebas, **D15**) | E | ⬜ | ⬜ |
| ADM-08 | Ver dinero según el rol (una función única usada por todas las pantallas) | `servicio.puede_ver_dinero`, `es_admin` | B | T | ⬜ | ⬜ |

## FMT — Formatos y textos
| ID | Funcionalidad / regla | Fuente | Destino | Prueba | Web | And |
|---|---|---|---|---|---|---|
| FMT-01 | Peso "4,85 lb (2 200 g)", 1 lb = 453,59237 g, KG_TO_LB = 2,2046226218 | `base.fmt_peso`, `lb_a_g`, `a_libras` | P | G | ⬜ | ⬜ |
| FMT-02 | Dinero USD (`fmt_usd`), números (`fmt_num`), fechas dd/mm/aaaa (`fmt_fecha`) | `base.py` | P | G | ⬜ | ⬜ |
| FMT-03 | Análisis con estado, puntos, peor estado y colores del semáforo | `base.analisis`, `estado`, `puntos`, `peor_estado`, `COLOR` | B/P | G | ⬜ | ⬜ |
| FMT-04 | Catálogos: formas de pago, tipos de movimiento, tipos de alimento, tipos de evento, categorías, tipos de capital, genéticas | `base.CATALOGOS` | P + seed | G | ⬜ | ⬜ |
| FMT-05 | Todos los mensajes de validación actuales (**82 `assert_` + 54 `raise ErrorNegocio`** en `logica/` y `datos/`) en español, con el mismo sentido; cada uno es un caso de prueba | `logica/*.py`, `datos/*.py` | B (`GRANJA_NEGOCIO`) | G T | ⬜ | ⬜ |
| FMT-06 | Funciones auxiliares de cálculo: `to_num`, `round_`, `safe_div`, `sum_`, `clamp`, `clean`, `codigo`, `to_date`, `today`, `add_days`, `days_between`, `g_a_lb`, `p2`, `_delta` | `base.py`, `alimentacion.py`, `alimento.py` | B/P (misma semántica: división entre 0 = 0, redondeo) | G | ⬜ | ⬜ |

## GUI — Guías y ayuda
| ID | Funcionalidad / regla | Fuente | Destino | Prueba | Web | And |
|---|---|---|---|---|---|---|
| GUI-01 | Guías de manejo, higiene y salud por etapa | `guias.py`, `menu_guias.py` | P (contenido) | E O | ⬜ | ⬜ |
| GUI-02 | Explicación de cada KPI ("¿Qué significa?", rango) | `indicadores` (`explica`, `rango`) | B/P | G | ⬜ | ⬜ |

## PAG — Pantallas actuales (revisión 3: los 34 archivos de `paginas/`, uno por uno)

**De dónde salen las cifras:**
- `paginas/` tiene **35 archivos `.py`**. Se excluye `__init__.py` (no es código de pantalla) → **34 archivos**.
- De esos 34:
  - **29 son pantallas accesibles hoy**: 19 desde el menú de `app.py` y 10 como pestañas dentro de otras;
  - **4 son pantallas heredadas que hoy NO se pueden abrir**, porque nadie las importa: `bajas.py`, `gastos.py`,
    `sanidad.py` y `ventas.py`;
  - **1 es un módulo auxiliar** (`_informe_html.py`, el generador del informe imprimible), que no es una pantalla.
- Además, `app.py` tiene **3 pantallas propias**: iniciar sesión, cambiar contraseña obligatoria y aviso de cuenta inválida
  o desactivada.
- **El "32" de la revisión 2 no era el número de pantallas.** Eran 30 filas que **agrupaban** varios archivos, más 2
  pantallas nuevas. Esta tabla lo reemplaza y **no omite ninguna**.

Destino: **W** = web, **A** = Android. "Pestaña" = se abre dentro de otra pantalla.

| # | Archivo actual | Cómo se llega hoy | Destino W | Destino A | Filas de la matriz | W | A |
|---|---|---|---|---|---|---|---|
| 1 | `inicio.py` | Menú | Inicio | Inicio | LOTE-08, LOTE-10, LOTE-12, AVI-03 | ⬜ | ⬜ |
| 2 | `lotes.py` | Menú | Lotes (lista, ficha, crear, editar, cierre) | Ídem | LOTE-01…04, LOTE-09, CIE-01…10 | ⬜ | ⬜ |
| 3 | `registro_diario.py` | Menú y pestaña de alimentación | Lote › Control › Diario | Ídem (offline) | DIA-01, DIA-02 | ⬜ | ⬜ |
| 4 | `pesaje_preventa.py` | Menú y pestaña de control | Lote › Control › Pesaje pre-venta | Ídem (offline) | DIA-09, DIA-10 | ⬜ | ⬜ |
| 5 | `lote_control.py` | Menú (contenedor de pestañas) | Lote › Control | Ídem | Navegación | ⬜ | ⬜ |
| 6 | `control_peso.py` | Pestaña de `lote_control` | Lote › Control › Pesos | Ídem (offline) | DIA-08 | ⬜ | ⬜ |
| 7 | `control_alimentacion.py` | Pestaña de `lote_control` | Lote › Control › Alimentación | Ídem | ALI-09 | ⬜ | ⬜ |
| 8 | `control_mortalidad.py` | Pestaña de `lote_control` | Lote › Control › Mortalidad | Ídem (offline) | DIA-03…07 | ⬜ | ⬜ |
| 9 | `control_tratamientos.py` | Pestaña de `lote_control` | Lote › Control › Tratamientos | Ídem (offline al crear) | SAN-01…06 | ⬜ | ⬜ |
| 10 | `control_conversion.py` | Pestaña de `lote_control` | Lote › Control › Conversión | Ídem | ALI-11 | ⬜ | ⬜ |
| 11 | `como_va_lote.py` | Pestaña de `lote_control` | Lote › Control › ¿Cómo va? | Ídem | KPI-26 | ⬜ | ⬜ |
| 12 | `lote_ventas.py` | Menú (y desde Registros) | Lote › Ventas | Ídem (con conexión) | VEN-01…18 | ⬜ | ⬜ |
| 13 | `lote_gastos.py` | Menú (y desde Registros), solo admin | Lote › Gastos | Ídem | FIN-01…04 | ⬜ | ⬜ |
| 14 | `lote_ingresos.py` | Menú (y desde Registros), solo admin | Lote › Ingresos | Ídem | FIN-05 | ⬜ | ⬜ |
| 15 | `lote_gestion.py` | Menú (contenedor de pestañas) | Lote › Gestión | Ídem | Navegación | ⬜ | ⬜ |
| 16 | `lote_resumen.py` | Pestaña de `lote_gestion` | Lote › Gestión › Resumen | Ídem | KPI-01…24, KPI-27, KPI-28 | ⬜ | ⬜ |
| 17 | `lote_reportes.py` | Pestaña de `lote_gestion` | Lote › Gestión › Reportes | Ídem | REP-01, REP-03, REP-04 | ⬜ | ⬜ |
| 18 | `lote_bodega.py` | Pestaña de `lote_gestion` | Lote › Gestión › Bodega | Ídem | ALI-01…08, ALI-13 | ⬜ | ⬜ |
| 19 | `alimento.py` | Lo usan `lote_bodega`, `registro_diario` y `registros` (funciones de bodega) | Integrado en Bodega | Ídem | ALI-01…08 | ⬜ | ⬜ |
| 20 | `informes.py` | Menú | Informes (comparativo, consolidado, respaldo) | Ídem | KPI-25, REP-02, REP-05 | ⬜ | ⬜ |
| 21 | `capital.py` | Menú, solo admin | Capital | Ídem | FIN-06, FIN-07 | ⬜ | ⬜ |
| 22 | `kardex.py` | Menú, solo admin | Kárdex | Ídem | FIN-08 | ⬜ | ⬜ |
| 23 | `registros.py` | Menú | Registros (consultar, editar, borrar) | Ídem (con conexión) | ADM-03 | ⬜ | ⬜ |
| 24 | `usuarios.py` | Menú, solo admin | Usuarios | Ídem | AUTH-04…07, AUTH-14 | ⬜ | ⬜ |
| 25 | `parametros.py` | Menú, solo admin | Parámetros y curva | Ídem | ADM-01, ADM-02, FIN-04 (categorías) | ⬜ | ⬜ |
| 26 | `menu_mas.py` | Menú | Más | Más | Navegación | ⬜ | ⬜ |
| 27 | `menu_avisos.py` | Menú | Avisos + **mensajes** (bandeja) + preferencias | Ídem | AVI-01…03, MSJ-01…03 | ⬜ | ⬜ |
| 28 | `menu_calculadora.py` | Menú | Calculadora | Ídem (offline) | ALI-10 | ⬜ | ⬜ |
| 29 | `menu_guias.py` | Menú | Guías | Ídem (offline) | GUI-01, AVI-05 | ⬜ | ⬜ |
| 30 | `_informe_html.py` | Auxiliar (no es una pantalla): informe imprimible | Generador de PDF / impresión | Generador de PDF | REP-01, REP-02 | ⬜ | ⬜ |
| 31 | `bajas.py` | **No accesible hoy** (heredada) | **Decisión D19** | **D19** | Sus funciones ya están en 8 (`control_mortalidad`): `api_bajas_guardar` | ⬜ | ⬜ |
| 32 | `gastos.py` | **No accesible hoy** (heredada) | **D19** | **D19** | Sus funciones ya están en 13 (`lote_gastos`): `api_gasto_guardar` | ⬜ | ⬜ |
| 33 | `sanidad.py` | **No accesible hoy** (heredada) | **D19** | **D19** | Sus funciones ya están en 9 y 23: `api_sanidad_guardar`, `retiro_activo` | ⬜ | ⬜ |
| 34 | `ventas.py` | **No accesible hoy** (heredada) | **D19** | **D19** | Sus funciones ya están en 12 (`lote_ventas`): `api_venta_guardar`, `api_venta_autorizar`, `api_venta_anular`, `api_venta_contexto` | ⬜ | ⬜ |
| app-1 | `app.py` › Iniciar sesión | Al entrar | Login | Login | AUTH-01, AUTH-02 | ⬜ | ⬜ |
| app-2 | `app.py` › Cambiar contraseña | Primer ingreso o voluntario | Cambiar contraseña | Ídem | AUTH-03, AUTH-12 | ⬜ | ⬜ |
| app-3 | `app.py` › Cuenta inválida o desactivada | Al detectarla | Aviso + cierre de sesión | Ídem | AUTH-02, AUTH-06 | ⬜ | ⬜ |
| nueva-1 | Pendientes de sincronizar | No existe hoy | n/a | **Propuesta** (CB-6) | DIA-12 | n/a | ⬜ |
| nueva-2 | Auditoría (admin) | No existe hoy | **Propuesta** (CB-11) | **Propuesta** (CB-11) | ADM-04 | ⬜ | ⬜ |

**Regla:** ninguna de las 34 desaparece sin tu autorización.
- Las 4 heredadas (31–34) **no se usan hoy** y todas sus funciones ya existen en pantallas activas. Recomiendo **no
  rehacerlas como pantallas aparte**, pero **es tu decisión (D19)**.
- Mientras no lo decidas, quedan como "pendiente", no como "eliminada".

## Validación (barrido automático del 2026-11-25)
- **Funciones de `logica/`:** se listaron todas (`def`) y se buscaron en esta matriz. Las que no aparecían eran auxiliares
  (agregadas en FMT-06) o estaban cubiertas sin su nombre. Se agregaron como filas propias:
  - merma (4 funciones);
  - `aves_vivas_en` y compañía (LOTE-11);
  - `estado_lote` (LOTE-12);
  - `dias_engorde` (LOTE-13).
- **Funciones públicas de `datos/`:** las de sesión y permisos quedan en AUTH-11…14, ADM-08 y LOTE-14. Las de
  infraestructura (`cargar_datos`, `refrescar`, `aplicar`, `seguimientos`, `cliente_servicio`, `verificar_*`) **se
  reemplazan** por RPC y RLS. Su efecto está cubierto por las filas de permisos (04) y de transacción.
- **Pantallas (revisión 3):** los 34 archivos de `paginas/` se mapean uno por uno (29 accesibles, 4 heredadas no accesibles y 1 auxiliar), más las 3 pantallas de `app.py` y 2 nuevas propuestas.
- **Corrección:** FMT-05 decía "85 `assert_`". El recuento real es **82 `assert_` + 54 `raise ErrorNegocio`**.
- **Edición en Registros:** ADM-03 solo decía "eliminación". La pantalla **también edita**; queda corregido.
- **Pendiente para la Fase 1.1:** repetir el barrido en el CI, para que falle si aparece una función o pantalla nueva sin
  fila.

---

**Totales (revisión 3):**
- **AUTH** 14 · **LOTE** 14 · **DIA** 12 · **ALI** 13 · **SAN** 6 · **VEN** 18 · **FIN** 9 · **KPI** 28 · **CIE** 10 · **REP** 5 · **AVI** 5 · **MSJ** 3 · **ADM** 8 · **FMT** 6 · **GUI** 2
- **Total: 153 filas funcionales + 39 entradas de pantallas** (34 archivos de `paginas/` + 3 de `app.py` + 2 nuevas propuestas).
- La versión anterior tenía 142 filas.

**Cómo se mantiene la matriz:**
- **Antes de la Fase 4.1,** Codex hace un barrido automático: lista cada `def` de `logica/`, cada página y cada `assert_`, y
  comprueba que todos aparecen en alguna fila.
- **Lo que falte** se agrega a la matriz **antes** de programar.
