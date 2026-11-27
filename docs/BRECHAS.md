# Brechas entre la app usada y GRANJA ERP

Comparación de lectura realizada el 26/11/2026. Fuente funcional: `../granja-pollos-web`; destino: este repo. “Parcial” significa que hay una aproximación, pero cambia el flujo, campos, cálculos o visibilidad.

## A) Mapa de navegación actual

La barra general (abajo en móvil, arriba en PC) muestra **Inicio · Diario · Ventas · Registros · Más**. Inicio lista lotes activos/finalizados y accesos rápidos. Diario y Ventas piden/recuerdan lote activo. ( `app.py`, `BARRA_GENERAL`, `_navegar`, `barra_navegacion`).

En lote: **Ventas · Gastos · Ingresos · Control · Gestión · Más**. Operario no ve Gastos ni Ingresos. Selector superior cambia lote conservando sección. Control tiene pestañas **Pesos** (control semanal y expander Pesaje pre-venta ave por ave), **Alimentación**, **Mortalidad**, **Tratamientos**, **Conversión**, **Cómo va** (`paginas/lote_control.py:8-22`). Gestión tiene Resumen/cierre, bodega y reportes (`paginas/lote_gestion.py`). Más enlaza Registro diario, Pesaje pre-venta, avisos, calculadora, guías, lotes, informes, registros, y solo admin: capital, kárdex, usuarios, parámetros (`app.py:24-42`).

Roles: ambos ven operación, control, preventa, lotes y ventas; solo admin ve gasto/ingreso del lote y páginas Capital, Kárdex, Usuarios, Parámetros. Gastos/ingresos y campos monetarios se restringen por rol. El menú mantiene accesos directos independientes a bajas, peso y alimento desde Registros/Más; no están enterrados dentro de una página única.

## B) Inventario por pantalla actual

| Pantalla actual | Campos (unidad; obligatorio) | Cálculos/totales mostrados | ¿Existe en nueva? | Qué falta/cambió | Archivo nueva |
|---|---|---|---|---|---|
| Inicio / lotes | fecha, galpón, genética, muestra/peso inicial lb o g, días objetivo, proveedor, área m², costo pollitos USD (admin); aves iniciales | tarjetas: día/etapa, vivos, bajas, alimento, pesos y balance admin | Parcial | nuevo crea/edita lote, pero falta el flujo de muestra y el dashboard funcional de tarjetas completo | `app/page.tsx`, `app/lotes/nuevo/page.tsx`, `[id]/page.tsx` |
| Registro diario | fecha, consumo lb/g, tipo alimento, agua L, temp mín/máx °C, observación; entrega bodega opcional/tipo/lb | sugerencia diaria, stock restante; historial, análisis de consumo/ave, desviación y amplitud térmica | Parcial | nuevo pone registro diario dentro de Control; carece de entrega desde bodega, sugerencia, stock y análisis visible inmediato/historial completo | `app/lotes/[id]/control/page.tsx` |
| Bajas/mortalidad | fecha, cantidad aves, motivo (14), unidad lb/g, pesos individuales opcionales, observación | aves vivas restantes, mortalidad acumulada %, semáforo, bajas semanales/por motivo e historial | Parcial | formulario incrustado en Control, usa contador; pesos en texto separado por comas, resumen reducido (sin semanal ni historial individual) | `app/lotes/[id]/control/page.tsx` |
| Control de peso semanal | fecha, aves muestra, peso total lb/g, observación, confirmación/unidad; día 0 | promedio/ave, curva esperada, desviación, biomasa, GDP, proyección, semáforos, historial | Parcial | muestra y promedio existen; formulario amontonado, faltan diálogo propio, confirmación explícita normal, curva/gráfica, GDP, biomasa, proyección desglosada/semáforos equivalentes | `app/lotes/[id]/control/page.tsx` |
| Pesaje preventa | fecha y peso vivo por ave (lb/g), secuencial | número pesadas, promedio válido sin atípicos, peso total, atípicos, lista reciente; comparación y merma admin | No | no hay tabla/acción para peso individual ni gestión de atípicos/vinculación a venta | `app/lotes/[id]/ventas/page.tsx` |
| Alimentación del lote/bodega | compra: tipo, cantidad lb/bultos, total USD, proveedor/factura/fecha; salida: tipo, cantidad, lote; ajuste ± | existencias/costo promedio por tipo, recomendación diaria y bultos, consumo, costos, stock y movimientos | Parcial | nueva solo registra entrega a lote con cantidad lb/bulto y costo USD/lb; no compra por bulto/total ni bodega, movimientos, stock/tipos/costo ponderado | `app/lotes/[id]/alimento/page.tsx` |
| Ventas lote | fecha, aves enteras, peso cliente lb/g, precio USD/lb, forma pago, comprador opcional, factura; nuevo también permite pesos/ave, unidad cobro, teléfono, lugar, producto, abono/entrega/nota | subtotal peso×precio en vivo; estado, cobrado, saldo, entrega, merma/rendimiento, filtros, venta autorizada | Parcial | no tiene subtotal vivo, preventa asociada ni merma; cliente requerido y teléfono visible; campos unidad de cobro/producto/encargo/factura faltantes | `app/lotes/[id]/ventas/page.tsx` |
| Autorizar venta | acción admin; datos de venta guardada | revalida vivas/retiro, merma/rendimiento y actualiza saldos de lote/parámetros | Parcial | autorización existe, pero sin control de retiro sanitario, pesaje asociado/merma/rendimiento ni flujo robusto de recalcular | `[id]/ventas/page.tsx`, `actions.ts`, `0005_ventas.sql` |
| Cobro | abono/importe, fecha, forma de pago | total, abonado, saldo, estado pagada/debe | Parcial | abono existe y saldo se lista; falta resumen superior de cuentas, cobro separado e interacción completa (marcar pendiente/pagada) | `[id]/ventas/page.tsx` |
| Gastos del lote | categoría, producto/descripción, cantidad/unidad, precio unitario o total, etapa, fecha, estado, nota, reparto opcional granja | total vivo (cantidad×precio), gasto por categoría, pendientes | Parcial | solo categoría, descripción y monto; sin cantidad, unidad, precio, etapa, proveedor, editar/borrar/reparto/categorías propias | `[id]/gastos/page.tsx` |
| Ingresos del lote | tipo, detalle, cliente, cantidad/unidad, precio o total, fecha, pagado, nota | por ventas y otros, total/estado | No | no hay página/tabla ingreso extra | Sin ruta |
| Control sanitario/tratamientos | fecha, tipo, producto, principio activo, dosis/unidad/vía, aves, días retiro, responsable, costo admin, observación | calendario, fin de retiro, costo y bloqueo venta | No | falta pantalla/datos; migración y protección de autorización necesarias | Sin ruta |
| Conversión | periodo/semana, alimento, peso y/o registro manual | ICA acumulado y semanal vs esperado | No | sin formulario, historial ni cálculo semanal | Sin ruta |
| Cómo va / resumen / reportes | selecciones de lote y periodo | KPIs productivos/económicos, comparativas y gráficas | Parcial | Resumen solo KPIs básicos; faltan consumo, sanidad, merma, costos/ingresos, comparativos e informes | `[id]/resumen/page.tsx` |
| Ficha y gestión/cierre | datos lote; confirmar gastos/costos faltantes, fecha, cierre/reapertura | balance final y estado lote | Parcial | ficha visible; faltan bodega, edición por operario autor, cierre/reapertura e informes | `[id]/page.tsx`, `editar/page.tsx` |
| Registros (edición), avisos, calculadora, guías | filtros/edición; lote/fecha/aves; consultas | historial, alertas, proyección de alimento/espacio y material de manejo | No | no hay destinos equivalentes | Sin rutas |
| Capital, Kárdex, usuarios, parámetros (admin) | movimientos/valores; configuración | saldo/autonomía, libros, usuarios y reglas de granja | Parcial | usuarios sí, pero el resto ausente y parámetros no administrables | `/usuarios`; demás sin rutas |

Obligatorios de campos según formularios actuales; opcionales indicados. La app vieja registra bajas con un peso por ave, no solo un peso total.

## C) Comentarios textuales del dueño: causa y referencia

1. **“Registra bajas / Registra pesos: no tenía esta opción”.** La acción existe, pero queda bajo `/lotes/[id]/control` en tres tarjetas dentro de la misma página larga junto a diario, mortalidad, análisis e historiales. `app/lotes/[id]/control/page.tsx:36-51`. La actual ofrece `Control` con pestaña Pesos/Mortalidad y pantallas propias; bajas con formulario/resultados/historial (`paginas/lote_control.py:8-22`, `paginas/control_mortalidad.py:26-76`, `paginas/control_peso.py:80-110`). Diagnóstico: problema de descubribilidad, arquitectura de pantalla y jerarquía; no ausencia de RPC.
2. **“Alimento: no voy a estar calculando cuánto cuesta la libra…”.** La nueva exige costo unitario decimal `USD/lb` en la entrega (solo admin) (`app/lotes/[id]/alimento/page.tsx:33-40`; `actions.ts`, `lib/alimento.ts`). La app actual compra cantidad por `lb` o `bultos` y captura **costo total de compra**; deriva costo/lb y pondera automáticamente (`paginas/lote_bodega.py:29-51`, `logica/alimento.py: api_alimento_guardar`). Brecha: modelo nuevo solo entrega directa con costo por libra; faltan compra, saco/bulto y costo total/derivación. Requiere migración para movimientos e inventario.
3. **“No me deja modificar el número… borrar el uno… no quiero contadores…”.** Cantidad de venta usa `PesosPorAve` y el componente `Contador` en control usa botones, no campo numérico directo. Referencias: `app/lotes/[id]/ventas/page.tsx:38-40`, `components/ui/index.tsx` (`Contador`), `components/ui/PesosPorAve.tsx`. Actual emplea `st.number_input` para aves (editable) en `paginas/lote_ventas.py:110-115` y bajas en `paginas/bajas.py:41-47`. Cambiar cantidad a `<input inputMode="numeric">` editable directamente y sin +/- como única forma.

   **“No me interesa el número del cliente pero deja ese campo”.** Venta nueva impone `required` a Cliente y también muestra Teléfono (`app/lotes/[id]/ventas/page.tsx:36-37`); la venta actual solo pide nombre opcional/comprador y no teléfono en el formulario simplificado (`paginas/ventas.py:50-57`); la interfaz lote tiene nombre, pero texto libre y por defecto Consumidor final (`paginas/lote_ventas.py:119`). El teléfono es dato opcional de esquema, innecesario para capturar la venta.

   **“No me sale el subtotal a cobrar”.** Nueva venta muestra el precio y peso en el formulario, pero no calcula ni renderiza peso×precio hasta después del guardado; solo lista ingreso/saldo de ventas ya existentes. `app/lotes/[id]/ventas/page.tsx:33-46`; acción calcula `ingreso=round(peso*precio,2)` en `supabase/migrations/0005_ventas.sql` función `crear_venta`. Actual calcula `total_venta = peso_total * precio` y muestra “Total a cobrar” antes de guardar (`paginas/lote_ventas.py:114-115, 143` [aprox.]).

   **“ese peso ingresado a la vista del cliente vamos a determinar la merma”.** Nueva solo recibe el peso cliente y calcula ingreso; no presenta kg/lb vivo ni merma/rendimiento, no tiene pesaje individual ni columnas para persistir esos cálculos (`ventas/page.tsx:39-40`; `0005_ventas.sql`, definición `ventas`). Actual compara pesajes vivos válidos con el peso de cliente, ver fórmula en D.

4. **“el control de peso semanal es una cosa y el peso preventa es otro”.** Nueva tiene únicamente control de muestra semanal; sus consultas incluyen `control_peso`, ninguna `pesaje_individual` (`control/page.tsx:14-24`), y no hay página preventa. La app actual los separa como control de muestra y captura secuencial individual (`paginas/control_peso.py:80-110`; `paginas/pesaje_preventa.py:22-46`). La ruta preventiva también aparece dentro de Pesos, separada por expander (`paginas/lote_control.py:8-22`).
5. **“no veo las vistas… campos disponibles han cambiado… le hace falta demasiado”.** Causa sistémica: MVP nuevo solo contiene lote, control (diario/bajas/peso), entrega alimento, ventas/cobros, gastos, resumen, usuarios; faltan muchas vistas y campos del inventario B. El actual enumera menú/rutas en `app.py:15-42`; las rutas nuevas se enumeran en `app/`. No es una discrepancia cosmética: faltan flujos y modelo de datos de sanidad, preventa, bodega, ingresos, conversión, cierre, reportes, capital y registros.

## D) Flujo actual de preventa a cobro y fórmulas

1. **Pesaje preventa:** capturar peso individual en lb o g. Normalizar `g / 453.59237` a lb. Si hay al menos cinco registros válidos, marcar atípico cuando `abs(peso - promedio_válido) / promedio_válido * 100 > OUTLIER_DESV_PCT` (parámetro por defecto habitual 30%). Promedio usa solo no-atípicos; conservar conteo, total y atípicos (`logica/operacion.py`, `api_pesaje_agregar`, `pesaje_resumen`; `paginas/pesaje_preventa.py`).
2. **Venta / peso a vista de cliente:** ingresar aves y peso entregado por báscula del cliente (lb/g), precio por lb y forma de pago. Subtotal exacto `round(peso_entregado_lb × precio_usd_lb, 2)`. Peso vivo de referencia `promedio_pesajes_válidos × aves_vendidas`, real si existe pesaje preventa; sin pesaje se estima `peso_entregado / (RENDIMIENTO_PCT/100)`, marcado como no real (`estimar_peso_vivo`, `api_venta_guardar`).
3. **Merma y rendimiento:** con referencia real, `merma_lb = peso_vivo - peso_entregado`; `merma_pct = (peso_vivo - peso_entregado) / peso_vivo × 100`; `merma_g = merma_lb × 453.59237`; `rendimiento_pct = peso_entregado / peso_vivo × 100`; valor de merma = merma_lb × precio/lb. Si no hay pesaje real, **no se informa merma** (evita inventarla), aunque se pueda calcular rendimiento estimado. Parámetros semáforo `MERMA_VERDE` (4%) y `MERMA_ROJO` (6%). Fórmula en `logica/merma.py:calcular_merma`; venta en `logica/operacion.py:estimar_peso_vivo`, `merma_real`, `api_venta_guardar`.
4. **Autorizar (admin):** revalida aves disponibles y retiro sanitario; fija estado Autorizada, fecha, recalcula vivos/biomasa, merma/rendimiento; actualiza precio por libra default y rendimiento configurado cuando real y entre 0–150% (`logica/operacion.py:api_venta_autorizar`).
5. **Cobro:** contado/transferencia nace cobrado; crédito genera deuda; registrar uno o más pagos, `saldo = max(0, round(ingreso - suma(pagos), 2))`. Actual: `logica/ventas_v2.py:cobro`, `api_pagar`. Nueva persiste ingreso y cuenta con RPC de cobro; carece del vínculo de pesajes y variables merma/rendimiento, así que no reproduce pasos 1–3.

## E) Brechas priorizadas

Estimación del tamaño del cambio. “Migración” indica nueva migración SQL necesaria; no ejecutar SQL aquí.

| Prioridad | Brecha | Tamaño | ¿Migración nueva? |
|---|---|---:|---|
| P1 | Accesos separados y visibles para Bajas, control semanal y preventa; separar formularios por tarea | M | No para accesos; sí preventa |
| P1 | Campo de aves editable/borrable directamente en venta, sin contador como única entrada | S | No |
| P1 | Subtotal/total a cobrar calculado en vivo | S | No |
| P1 | Peso preventa individual, atípicos y vínculo a venta para calcular merma/rendimiento | L | Sí |
| P1 | Venta recoge peso cliente, muestra merma y rendimiento reales solo con muestra válida | L | Sí |
| P1 | Compra de alimento por bultos/sacos y costo total; costo unitario derivado, bodega/saldo | L | Sí |
| P1 | Formularios cortos para celular; sacar diario/bajas/peso de la página amontonada | M | No |
| P1 | Dejar cliente opcional y teléfono no requerido/retirable del formulario operativo | S | No |
| P2 | Sanidad/tratamientos y bloqueo por periodo de retiro antes de autorizar | L | Sí |
| P2 | Registro diario con entrega de bodega, sugerencia y disponibilidad calculada | M | Sí, para movimiento/stock |
| P2 | Gastos por cantidad×precio/unidad, categoría y reparto; edición/borrado | M | Sí |
| P2 | Ingresos extra del lote y pagos/estado pagado | M | Sí |
| P2 | Control semanal completo: curva, biomasa, GDP, proyección, desviación y semáforo | M | Probablemente no; cálculos/UI |
| P2 | Mortalidad con pesos individuales/motivos/historial semanal, borrar y recalcular | M | Sí para campos/operación/recalcular |
| P2 | Conversión semanal automática/manual y “Cómo va” | L | Sí |
| P2 | Cierre/reapertura y resumen económico productivo fiel | L | Sí |
| P3 | Reportes/comparación, calculadora, guías, avisos, registros editables | L | Según alcance, algunas sí |
| P3 | Capital y Kárdex | L | Sí |
| P3 | Gestión parámetros operativos desde rol admin | M | No, si parámetros existentes |

## F) Diseño visual por pantalla nueva

- **Ficha/lotes:** navegación por pestañas en una fila puede comprimirse en 360 px; priorizar enlaces visibles de tareas y revisar desbordamiento. El menú actual reduce el hallazgo de acciones al ubicar Control como sección única.
- **Control:** tres formularios completos (diario, bajas, peso) comparten una pantalla con historiales y análisis. Alto scroll, tareas mezcladas. Contador de bajas y peso separado por comas dificultan captura bajo sol/una mano; ninguna acción individual se descubre desde ficha en un toque.
- **Ventas:** formulario completo y tarjetas de cada venta se apilan; selector `PesosPorAve` tiene control +/- (no escritura directa), no muestra subtotal en vivo, cliente marcado requerido, campos de contacto distraen. Falta resumen preventa/merma antes de guardar.
- **Alimento:** formulario pide costo/lb manual al admin y omite compra de bultos a costo total; recomienda bultos, pero no permite capturar la compra de modo natural. Sin total de compra vivo.
- **Gastos:** captura únicamente monto total, omite campos de cantidad y precio habituales; lista larga de gastos en tarjetas sin resumen de saldo por pagar.
- **Resumen:** tarjetas de KPI apiladas; una vista de lectura pertinente, pero reemplaza varias pantallas de operación y reportes actuales.
- **Nuevo/editar lote:** formulario largo con campos técnicos mezclados. Costos solo admin, bien por permiso; peso inicial admite unidad separada. Dividir en pasos/hojas si el formulario excede la pantalla móvil.
- **Usuarios:** formulario admin correcto como flujo aislado; no sustituye las páginas sin equivalencia del menú actual.

En toda captura numérica principal, verificar input táctil editable con `inputMode=numeric|decimal`, fuente de al menos 16 px, unidades visibles, objetivo táctil ≥48 px, cálculo vivo y ausencia de scroll horizontal en 360–430 px. Las conclusiones visuales derivan del JSX/estructura; no se ejecutó navegador en esta auditoría.
