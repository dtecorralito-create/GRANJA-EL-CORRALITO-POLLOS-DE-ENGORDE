# 14 — Inventario de la base de datos (generado desde los SQL del repositorio)

> **AVISO (2026-11-25):** el plan de trabajo vigente es **`PLAN-MVP.md`** (versión simplificada: una app web PWA, Supabase, TypeScript, sin offline ni push). Este documento queda como **referencia** de reglas, KPIs y pantallas; no hay que cumplirlo completo.

**Paquete `granja-erp` · Revisión 4 · 2026-11-25** · Enfoque: **proyecto nuevo desde cero** (documento 16) · Estado: **propuesta para aprobación** · Referencia de reglas: `granja-pollos-web` `main` = `0765e96`.

Fuente: `granja-pollos-web` `origin/main`, archivos `supabase/` en orden de instalación. **Generado por script, solo lectura.** Representa lo que los SQL crean; la Fase 6.1 lo contrasta con la base real (consultas `information_schema` / `pg_policies`, de solo lectura) para detectar diferencias entre los SQL y producción.

Resumen: **19 tablas**, 51 políticas RLS (25 de ellas creadas en bucles dinámicos), 13 funciones, 22 triggers, 3 vistas, 12 índices, 1 secuencias.

> **Revisión 3:**
> - el script ahora cuenta las políticas creadas en **bucles dinámicos** (`foreach … execute format`), los triggers
>   generados por la v9 tabla por tabla y el trigger sobre `auth.users`;
> - la versión anterior anunciaba 26 políticas y 4 triggers, y **ambas cifras estaban incompletas**;
> - los índices eran y son 12 (11 normales + 1 único).
>
> **Índices implícitos:** cada clave primaria y cada `unique` crea además su propio índice. No se listan aquí; se verán en
> la comparación con la base real (05 §8).

# Parte A — Sistema ACTUAL (referencia para diseñar el esquema nuevo; **no se modifica**)

## Tablas y columnas

| Tabla | Creada en | RLS | Columnas | Columnas añadidas después |
|---|---|---|---|---|
| `avisos_config` | v2.sql | sí | usuario_id, clave, activo | — |
| `bajas` | TODO_EN_UNO.sql | sí | id_baja, id_grupo, fecha, id_lote, edad_dias, num_ave, peso_lb, peso_g, unidad_ingreso, obs, usuario, created_by, created_at | motivo (v2.sql) |
| `capital` | TODO_EN_UNO.sql | sí | fecha, tipo, descripcion, monto, obs, usuario, id_capital, created_by, created_at | — |
| `control_peso` | TODO_EN_UNO.sql | sí | id_control, fecha, id_lote, edad_dias, aves_muestra, peso_total_ingresado, unidad, peso_total_lb, peso_prom_lb, peso_ref_lb, desviacion_pct, gdp_lb, aves_vivas, biomasa_lb, resultado, obs, usuario, created_by, created_at | — |
| `conversion_semanal` | v2.sql | sí | id_conv, id_lote, semana, alimento_lb, aves, peso_ini_lb, peso_fin_lb, obs, usuario, created_by, created_at | — |
| `gastos` | TODO_EN_UNO.sql | sí | fecha, id_lote, categoria, subcategoria, descripcion, monto, moneda, tipo, proveedor, factura, forma_pago, estado, fecha_venc, comprobante, obs, usuario, id_gasto, created_by, created_at | cantidad (v2.sql), unidad (v2.sql), precio_unit (v2.sql), etapa (v2.sql) |
| `ingresos` | v2.sql | sí | id_ingreso, fecha, id_lote, tipo, descripcion, cliente, cantidad, unidad, precio_unit, total, pagado, obs, usuario, created_by, created_at | — |
| `lotes` | TODO_EN_UNO.sql | sí | id_lote, id_galpon, fecha_ingreso, aves_iniciales, costo_pollito_total, peso_inicial_lb, genetica, proveedor, aves_vivas_actual, lb_canal_acum, aves_vendidas_acum, estado, fecha_cierre, obs, area_m2, created_by, created_at | dias_objetivo (v2.sql) |
| `lotes_cerrados` | TODO_EN_UNO.sql | sí | id_lote, id_galpon, fecha_ingreso, fecha_cierre, dias_engorde, aves_iniciales, aves_vendidas, mortalidad_total, viabilidad_pct, lb_producidas, peso_prom_final_lb, gdp_lb, alimento_entregado_lb, ica, costo_pollitos, costo_alimento, costo_sanidad, costo_gastos, costo_total, ingreso_total, margen_bruto, rentabilidad_pct, costo_lb, margen_lb, pct_alimento, rendimiento_prom_pct, score, nivel, fecha_registro, iep, cv_pct, costo_ave, roi, precio_minimo_lb, punto_equilibrio_pct, indice_merito, merito, created_by, created_at | confirma_gastos (v6_cierre_lotes.sql), pollitos_sin_costo (v6_cierre_lotes.sql), pollitos_sin_costo_motivo (v6_cierre_lotes.sql), alimento_sin_costo (v6_cierre_lotes.sql), alimento_sin_costo_motivo (v6_cierre_lotes.sql) |
| `mensajes` | v4_mensajes.sql | sí | id_mensaje, de_id, de_nombre, para_id, texto, creado_en, leido, guardado, borrado, respuesta_a | — |
| `mov_alimento` | TODO_EN_UNO.sql | sí | fecha, tipo_mov, id_lote, tipo_alimento, cantidad_lb, costo_unit_usd_lb, costo_total, proveedor, factura, usuario, id_mov, obs, created_by, created_at | — |
| `pagos_venta` | v2.sql | sí | id_pago, id_venta, fecha, monto, forma_pago, obs, usuario, created_by, created_at | — |
| `parametros` | TODO_EN_UNO.sql | sí | nombre, valor, created_by, created_at | — |
| `perfiles` | TODO_EN_UNO.sql | sí | id, nombre, correo, rol, activo, created_at | — |
| `pesaje_individual` | TODO_EN_UNO.sql | sí | id_registro, id_lote, fecha_pesaje, hora, num_ave, peso_vivo_lb, peso_cliente_lb, rendimiento_pct, peso_vivo_g, es_outlier, lote_faena, operador, obs, created_by, created_at | — |
| `registro_diario` | TODO_EN_UNO.sql | sí | fecha, id_lote, edad_dias, mortalidad, causa, aves_vivas, peso_prom_lb, aves_muestra, consumo_alimento_lb, tipo_alimento, agua_cm, temp_c, obs, usuario, id_registro, unidad, temp_min_c, temp_max_c, created_by, created_at | — |
| `sanidad` | TODO_EN_UNO.sql | sí | fecha, id_lote, edad_dias, tipo_evento, producto, principio_activo, dosis, unidad, via, aves_tratadas, dias_retiro, fecha_fin_retiro, costo, responsable, obs, usuario, id_sanidad, created_by, created_at | duracion_dias (v2.sql), hora (v2.sql) |
| `tabla_referencia` | TODO_EN_UNO.sql | sí | genetica, edad_dias, peso_lb, consumo_dia_lb_ave, created_by, created_at | — |
| `ventas` | TODO_EN_UNO.sql | sí | id_venta, fecha, id_lote, aves_vendidas, peso_pesado_lb, peso_prom_lb, precio_usd_lb, ingreso_usd, comprador_nota, forma_pago, factura, merma_pct, peso_facturable_lb, rendimiento_pct, peso_vivo_est_lb, estado_venta, fecha_autorizacion, obs, usuario, created_by, created_at | cliente (v2.sql), telefono (v2.sql), lugar_entrega (v2.sql), producto (v2.sql), unidad_cobro (v2.sql), pesos_json (v2.sql), es_encargo (v2.sql), entregado (v2.sql) |

## Relaciones (claves foráneas)

| Tabla | Columna | Referencia |
|---|---|---|
| `registro_diario` | id_lote | `lotes` |
| `pesaje_individual` | id_lote | `lotes` |
| `ventas` | id_lote | `lotes` |
| `sanidad` | id_lote | `lotes` |
| `bajas` | id_lote | `lotes` |
| `control_peso` | id_lote | `lotes` |
| `pagos_venta` | id_venta | `ventas` |
| `ingresos` | id_lote | `lotes` |
| `conversion_semanal` | id_lote | `lotes` |

## Políticas RLS (última versión de cada una; incluye las creadas en bucles dinámicos)

| Tabla | Política | Operación | Archivo |
|---|---|---|---|
| `avisos_config` | avisos_config_propios | all | v10_rls_usuario_activo.sql |
| `bajas` | bajas_delete | delete | TODO_EN_UNO.sql (bucle) |
| `bajas` | bajas_insert | insert | TODO_EN_UNO.sql (bucle) |
| `bajas` | bajas_lectura | select | TODO_EN_UNO.sql (bucle) |
| `bajas` | bajas_update | update | TODO_EN_UNO.sql (bucle) |
| `capital` | capital_admin_all | all | TODO_EN_UNO.sql (bucle) |
| `control_peso` | control_peso_delete | delete | TODO_EN_UNO.sql (bucle) |
| `control_peso` | control_peso_insert | insert | TODO_EN_UNO.sql (bucle) |
| `control_peso` | control_peso_lectura | select | TODO_EN_UNO.sql (bucle) |
| `control_peso` | control_peso_update | update | TODO_EN_UNO.sql (bucle) |
| `conversion_semanal` | conversion_semanal_escritura | all | v10_rls_usuario_activo.sql |
| `conversion_semanal` | conversion_semanal_insert | insert | v5_rls_conversion_semanal.sql |
| `conversion_semanal` | conversion_semanal_lectura | select | v2.sql |
| `gastos` | gastos_admin_all | all | TODO_EN_UNO.sql (bucle) |
| `ingresos` | ingresos_admin_all | all | v2.sql (bucle) |
| `lotes` | lotes_delete | delete | TODO_EN_UNO.sql |
| `lotes` | lotes_insert | insert | TODO_EN_UNO.sql |
| `lotes` | lotes_select_admin | select | TODO_EN_UNO.sql |
| `lotes` | lotes_update | update | TODO_EN_UNO.sql |
| `lotes_cerrados` | lotes_cerrados_admin_all | all | TODO_EN_UNO.sql (bucle) |
| `mensajes` | mensajes_actualizar_recibidos | update | v10_rls_usuario_activo.sql |
| `mensajes` | mensajes_admin_borrar | delete | v4_mensajes.sql |
| `mensajes` | mensajes_insertar_propios | insert | v10_rls_usuario_activo.sql |
| `mensajes` | mensajes_leer_propios | select | v4_mensajes.sql |
| `mov_alimento` | mov_alimento_delete | delete | TODO_EN_UNO.sql |
| `mov_alimento` | mov_alimento_insert | insert | TODO_EN_UNO.sql |
| `mov_alimento` | mov_alimento_select_admin | select | TODO_EN_UNO.sql |
| `mov_alimento` | mov_alimento_update | update | TODO_EN_UNO.sql |
| `pagos_venta` | pagos_venta_admin_all | all | v2.sql (bucle) |
| `parametros` | parametros_admin_write | all | TODO_EN_UNO.sql (bucle) |
| `parametros` | parametros_lectura | select | TODO_EN_UNO.sql (bucle) |
| `perfiles` | perfiles_select_self_admin | select | TODO_EN_UNO.sql |
| `perfiles` | perfiles_update_admin | update | TODO_EN_UNO.sql |
| `pesaje_individual` | pesaje_individual_delete | delete | TODO_EN_UNO.sql (bucle) |
| `pesaje_individual` | pesaje_individual_insert | insert | TODO_EN_UNO.sql (bucle) |
| `pesaje_individual` | pesaje_individual_lectura | select | TODO_EN_UNO.sql (bucle) |
| `pesaje_individual` | pesaje_individual_update | update | TODO_EN_UNO.sql (bucle) |
| `registro_diario` | registro_diario_delete | delete | TODO_EN_UNO.sql (bucle) |
| `registro_diario` | registro_diario_insert | insert | TODO_EN_UNO.sql (bucle) |
| `registro_diario` | registro_diario_lectura | select | TODO_EN_UNO.sql (bucle) |
| `registro_diario` | registro_diario_update | update | TODO_EN_UNO.sql (bucle) |
| `sanidad` | sanidad_delete | delete | TODO_EN_UNO.sql |
| `sanidad` | sanidad_insert | insert | TODO_EN_UNO.sql |
| `sanidad` | sanidad_select_admin | select | TODO_EN_UNO.sql |
| `sanidad` | sanidad_update | update | TODO_EN_UNO.sql |
| `tabla_referencia` | tabla_referencia_admin_write | all | TODO_EN_UNO.sql (bucle) |
| `tabla_referencia` | tabla_referencia_lectura | select | TODO_EN_UNO.sql (bucle) |
| `ventas` | ventas_delete | delete | TODO_EN_UNO.sql |
| `ventas` | ventas_insert | insert | TODO_EN_UNO.sql |
| `ventas` | ventas_select | select | TODO_EN_UNO.sql |
| `ventas` | ventas_update | update | TODO_EN_UNO.sql |

## Funciones

| Objeto | Archivo |
|---|---|
| `aplicar_plan` | v7_transacciones.sql |
| `asignar_factura` | v8_facturas.sql |
| `crear_perfil_usuario` | v3_seguridad.sql |
| `es_admin` | TODO_EN_UNO.sql |
| `granja_aves_lote` | v9_aves_vivas_concurrencia.sql |
| `granja_recalcular_lote` | v9_aves_vivas_concurrencia.sql |
| `granja_rol` | v9_aves_vivas_concurrencia.sql |
| `granja_trg_aves_del` | v9_aves_vivas_concurrencia.sql |
| `granja_trg_aves_ins` | v9_aves_vivas_concurrencia.sql |
| `granja_trg_aves_upd` | v9_aves_vivas_concurrencia.sql |
| `granja_trg_lote_cerrado` | v9_aves_vivas_concurrencia.sql |
| `granja_trg_lotes` | v9_aves_vivas_concurrencia.sql |
| `usuario_activo` | v10_rls_usuario_activo.sql |

## Triggers

| Objeto | Archivo |
|---|---|
| `al_registrar_usuario_crear_perfil (auth.users)` | TODO_EN_UNO.sql |
| `granja_aves_del (public.bajas)` | v9_aves_vivas_concurrencia.sql |
| `granja_aves_del (public.registro_diario)` | v9_aves_vivas_concurrencia.sql |
| `granja_aves_del (public.ventas)` | v9_aves_vivas_concurrencia.sql |
| `granja_aves_ins (public.bajas)` | v9_aves_vivas_concurrencia.sql |
| `granja_aves_ins (public.registro_diario)` | v9_aves_vivas_concurrencia.sql |
| `granja_aves_ins (public.ventas)` | v9_aves_vivas_concurrencia.sql |
| `granja_aves_upd (public.bajas)` | v9_aves_vivas_concurrencia.sql |
| `granja_aves_upd (public.registro_diario)` | v9_aves_vivas_concurrencia.sql |
| `granja_aves_upd (public.ventas)` | v9_aves_vivas_concurrencia.sql |
| `granja_lote_cerrado (public.bajas)` | v9_aves_vivas_concurrencia.sql |
| `granja_lote_cerrado (public.control_peso)` | v9_aves_vivas_concurrencia.sql |
| `granja_lote_cerrado (public.conversion_semanal)` | v9_aves_vivas_concurrencia.sql |
| `granja_lote_cerrado (public.gastos)` | v9_aves_vivas_concurrencia.sql |
| `granja_lote_cerrado (public.ingresos)` | v9_aves_vivas_concurrencia.sql |
| `granja_lote_cerrado (public.mov_alimento)` | v9_aves_vivas_concurrencia.sql |
| `granja_lote_cerrado (public.pesaje_individual)` | v9_aves_vivas_concurrencia.sql |
| `granja_lote_cerrado (public.registro_diario)` | v9_aves_vivas_concurrencia.sql |
| `granja_lote_cerrado (public.sanidad)` | v9_aves_vivas_concurrencia.sql |
| `granja_lote_cerrado (public.ventas)` | v9_aves_vivas_concurrencia.sql |
| `granja_lotes (public.lotes)` | v9_aves_vivas_concurrencia.sql |
| `ventas_asignar_factura (public.ventas)` | v8_facturas.sql |

## Vistas

| Objeto | Archivo |
|---|---|
| `v_lotes_op` | TODO_EN_UNO.sql |
| `v_mov_alimento_op` | TODO_EN_UNO.sql |
| `v_sanidad_op` | TODO_EN_UNO.sql |

## Índices

| Objeto | Archivo |
|---|---|
| `idx_bajas_lote_fecha (bajas)` | TODO_EN_UNO.sql |
| `idx_control_peso_lote_fecha (control_peso)` | TODO_EN_UNO.sql |
| `idx_gastos_lote_fecha (gastos)` | TODO_EN_UNO.sql |
| `idx_ingresos_lote_fecha (ingresos)` | v2.sql |
| `idx_lotes_fecha (lotes)` | TODO_EN_UNO.sql |
| `idx_mov_alimento_lote_fecha (mov_alimento)` | TODO_EN_UNO.sql |
| `idx_pagos_venta_venta (pagos_venta)` | v2.sql |
| `idx_pesaje_individual_lote_fecha (pesaje_individual)` | TODO_EN_UNO.sql |
| `idx_registro_diario_lote_fecha (registro_diario)` | TODO_EN_UNO.sql |
| `idx_sanidad_lote_fecha (sanidad)` | TODO_EN_UNO.sql |
| `idx_ventas_lote_fecha (ventas)` | TODO_EN_UNO.sql |
| `ventas_factura_unica (ventas)` | v8_facturas.sql |

## Secuencias

| Objeto | Archivo |
|---|---|
| `ventas_factura_seq` | v8_facturas.sql |

# Parte B — Diseño del sistema NUEVO (base nueva desde cero; las mejoras siguientes no están aprobadas)

El esquema nuevo **reproduce las 19 tablas de la Parte A** como punto de partida (mismas entidades y columnas útiles) y
añade lo siguiente, según las decisiones.

## B.1 Tablas nuevas
| Tabla | Columnas principales | Para qué | Depende de |
|---|---|---|---|
| `operaciones` | id_operacion (PK, uuid), usuario_id, rpc, resultado (jsonb), creada_en | Idempotencia: la misma operación no se ejecuta dos veces | **CB-1** |
| `auditoria` | id, cuando, usuario_id, rpc, id_lote, id_operacion, resultado (ok o rechazado), motivo | Trazabilidad inmutable (sin update ni delete) | **CB-11** |
| `clientes` | id_cliente (texto, formato R3), nombre, telefono, lugar, created_by, created_at | Ficha de cliente, autocompletar (**propuesto**: hoy no existe) y deudas por cliente. Hoy el cliente es texto libre en `ventas.cliente`; `ventas_v2.clientes` es una función Python sin uso, **no una tabla** | **D9 / CB-4** |
| `dispositivos` | id, usuario_id, token, plataforma, app_version, activo, ultimo_uso | Tokens de push por celular | **CB-5 / D6** |
| `notificaciones` | id, usuario_id, tipo, referencia, clave_unica (unique), titulo, cuerpo, estado, intentos, proximo_intento, expira_en, enviando_desde, ticket_id, entregada_en, leida_en, creada_en | Campana + cola de push (13 §2 y §7) | **CB-5 / D6** (la campana sola: **CB-13**) |
| `config_app` | clave, valor (version_minima_android, version_minima_web, modo_mantenimiento) | Impedir escribir con apps viejas; mantenimiento | **CB-12** |

## B.2 Columnas nuevas en tablas actuales
| Columna | Tablas | Para qué | Depende de |
|---|---|---|---|
| `id_operacion` (uuid, nullable; las filas históricas quedan en NULL) | Tablas de negocio con escritura | Enlazar cada fila con su operación | **CB-1** |
| `updated_by`, `updated_at` | Tablas de negocio | Quién y cuándo modificó | **CB-11** |
| `id_cliente` (nullable) | `ventas` | Relación con `clientes`; se conserva `ventas.cliente` (texto) | **D9 / CB-4** |

## B.3 Funciones y RPC nuevas
| Grupo | Ejemplos | Depende de |
|---|---|---|
| Seguridad común | `exigir_usuario_activo()`, `exigir_rol()` | Técnico (mismas reglas de hoy); se aprueba con el plan (P-01) |
| Escritura por acción | `rpc_crear_lote`, `rpc_bajas`, `rpc_venta`, `rpc_autorizar_venta`, `rpc_cerrar_lote`… (02, Etapa 4) | Técnico; su comportamiento debe ser idéntico (matriz 03) |
| Cálculo | `kpis_lote`, `kpis_granja`, `seguimiento_lote`, `recalcular_costos`, `avisos` | **D3** (dónde se calculan los KPIs) y **CB-10** (desempate de costos) |
| Stock con bloqueo | Dentro de `rpc_mov_alimento` | **CB-2** |
| Notificaciones | `pg_cron` diario y de recuperación (13 §7) | **CB-5 / CB-13** |

## B.4 Escritura solo por RPC (desde la `0001`)
| Regla | Depende de |
|---|---|
| Sin `insert/update/delete` directo en las tablas de negocio para `authenticated`; toda escritura por RPC `security definer`. No se reproduce `aplicar_plan` | **CB-3** (reformulado) |

## B.5 Qué se conserva del diseño actual (en la base nueva)
- Las mismas entidades y las columnas útiles.
- Las claves de texto con el formato R3 (00 §4.2).
- Las reglas de RLS (equivalentes, matriz 04).
- Las protecciones de v8 y v9 (facturas, aves vivas, lote cerrado), **reimplementadas** desde la primera migración.
- **La base actual no se modifica.**
