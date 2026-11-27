# Contratos de base de datos — semanas 3 a 5

Todas las consultas normales se hacen con el cliente SSR del usuario. No usar la clave service role. Las funciones SECURITY DEFINER comprueban `usuario_activo()` o `es_admin()` internamente.

## Lecturas y permisos

- `registro_diario`, `control_peso`: admin y operario activo pueden leer; crean filas propias en lotes activos; pueden editar/borrar las propias en lotes activos. Admin también puede gestionar filas de otros.
- `bajas`: ambos roles leen; no hay inserción directa; solo `registrar_bajas`. Admin puede borrar filas en lote activo.
- `parametros`, `tabla_referencia`: usuario activo lee; solo admin escribe.
- `entregas_alimento`: lectura mediante `v_entregas_alimento`; el operario recibe `costo_lb = null`. Un trigger `BEFORE INSERT` calcula e impone `costo_lb` como promedio ponderado de compras del mismo tipo, ignorando el valor enviado; queda nulo si aún no hay compras. Admin ve costos y gestiona en lotes activos. La vista usa el propietario porque debe consultar `costo_lb`, cuya lectura directa está revocada al operario; el filtro explícito `usuario_activo()` y la proyección de costo nulo para no-admin limitan lo expuesto. Se revoca acceso a `public` y `anon`; también se revoca ejecución pública de la función del trigger.
- `ventas`: el operario lee `v_ventas_op`, que omite peso, detalle de pesos, precio e ingreso; el acceso directo a `peso_pesado_lb` y `pesos_json` también está revocado. La vista usa el propietario por la proyección de la tabla con permisos por columna y aplica filtros explícitos `usuario_activo()` y `not es_admin()`; se revoca acceso a `public` y `anon`. Admin consulta `v_ventas_admin`, filtrada explícitamente por usuario activo y rol admin. Usuario activo crea ventas en progreso; admin autoriza o anula mediante funciones.
- `pagos_venta`, `gastos_lote`: solo admin. El pago inicial de contado se inserta dentro de `crear_venta`.
- `v_lotes_resumen`: conteos y aves vivas, sin datos monetarios. Usa `security_invoker=true` para aplicar las RLS de las tablas subyacentes y filtra además por `usuario_activo()`; se revoca acceso a `public` y `anon`.

Las vistas `v_entregas_alimento`, `v_ventas_op` y `v_ventas_admin` conservan el contexto del propietario porque deben proyectar columnas que no se conceden directamente al operario. Cada una aplica su filtro de rol/usuario activo en la definición y revoca `public`/`anon`; no debe quitarse ese filtro.

## RPC

Todas retornan JSON `{ok:true,...}`. Las operaciones repetidas responden `{ok:true,repetido:true}`.

- `registrar_bajas(p_id_lote text,p_fecha date,p_cantidad int,p_motivo text,p_pesos numeric[] default null,p_obs text default null,p_id_operacion uuid)`: usuario activo. Bloquea lote y limita las bajas a aves disponibles. Error: `GRANJA: Solo hay % aves vivas en el lote %`; también lote inexistente/cerrado y cantidad inválida.
- `crear_venta(p_id_venta,p_id_lote,p_fecha,p_aves,p_peso,p_precio,p_forma,p_cliente,p_id_operacion)`: crea venta y pago automático para efectivo/transferencia. El retorno incluye `ingreso_usd`.
- `autorizar_venta(p_id_venta,p_id_operacion)`: admin; lee inicialmente el lote de la venta, bloquea primero la fila de `lotes` con `FOR UPDATE` y después bloquea/revalida la venta. La clave única `ventas.autorizacion_id_operacion` hace idempotente el reintento. Valida existencia de aves. Error de tope idéntico a bajas. Actualiza `PRECIO_LB_DEFAULT` con el precio autorizado. En el MVP no se registra pesaje real pre-venta, por lo que no actualiza `RENDIMIENTO_PCT`; cuando exista ese dato, solo se actualizará si el rendimiento calculado es mayor que 0 y menor o igual a 150.
- `registrar_cobro(p_id_venta,p_monto,p_fecha,p_forma,p_id_operacion)`: admin; el lote puede estar cerrado; rechaza ventas anuladas con error `GRANJA: No se puede cobrar una venta anulada`; el error por exceso es `GRANJA: El cobro supera el saldo %`.
- `anular_venta(p_id_venta,p_motivo)`: admin; marca la venta anulada, devolviendo automáticamente las aves al conteo.

Desde una Server Action, crear cliente con sesión de usuario y llamar, por ejemplo:

```ts
const { data, error } = await supabase.rpc("registrar_bajas", {
  p_id_lote,
  p_fecha,
  p_cantidad,
  p_motivo,
  p_pesos,
  p_obs,
  p_id_operacion,
});
```

Generar `crypto.randomUUID()` al abrir/preparar el formulario, incluirlo como campo oculto y reutilizar el mismo valor en todos los reintentos de ese envío. Para una operación nueva se crea otro UUID.

**Orden obligatorio de bloqueo:** toda función que modifique el conteo de aves bloquea primero el lote y luego cualquier venta asociada. `autorizar_venta` puede leer `id_lote` sin bloqueo para localizarlo, pero siempre adquiere `FOR UPDATE` del lote antes de bloquear la fila de venta y vuelve a validar la relación. No invertir este orden: evita interbloqueos y serializa el recálculo de aves.

## Pruebas manuales en Supabase

1. En un lote activo con 100 aves, ejecutar bajas por 60 con UUID `...001`; ejecutar después otra baja por 50 (UUID distinto): debe fallar con `GRANJA: Solo hay 40 aves vivas...`.
2. Repetir exactamente la operación de bajas usando el UUID `...001`: debe retornar `repetido:true` y no insertar más filas.
3. Crear una venta en progreso y llamar `autorizar_venta` dos veces: la segunda debe retornar `repetido:true`; `v_lotes_resumen.aves_vivas` solo descuenta una vez.
4. Registrar cobro con UUID propio y repetir la misma RPC/UUID: la segunda respuesta debe ser repetida y el saldo no variar.
5. Iniciar como operario: `select * from v_ventas_op` no contiene `peso_pesado_lb`, `pesos_json`, `precio_usd_lb` ni `ingreso_usd`; probar también `select peso_pesado_lb from ventas` y `select pesos_json from ventas`, que deben ser denegados. `v_entregas_alimento.costo_lb` es nulo. Leer la tabla directa de entregas no concede columna `costo_lb`.
6. Como admin, repetir autorización con el mismo `id_operacion`: devuelve `repetido:true`; repetir el UUID en otra venta tampoco autoriza otra operación. Verificar que `PRECIO_LB_DEFAULT` cambió al precio de la venta y que `RENDIMIENTO_PCT` se conserva porque el MVP no tiene pesaje real pre-venta.
7. Intentar `registrar_cobro` sobre venta anulada: debe fallar con `GRANJA: No se puede cobrar una venta anulada`. Intentar crear venta con aves superiores a las vivas, peso cero, precio negativo o forma no válida: debe fallar con error `GRANJA:`.
8. En lote cerrado, intentar insertar, editar y borrar un gasto: cada operación debe ser denegada por RLS.

## Ola A2 — migración 0008

Aplicar `0008_registros_sanidad_bodega.sql` después de la 0007. No editar las migraciones anteriores. Todas las llamadas se hacen con el cliente SSR del usuario después de `exigirUsuario`; no usar el cliente admin para operaciones.

### Gastos y categorías

`gastos_lote.num_factura text null` almacena el número de factura. `categoria` permanece texto para no invalidar ni reescribir registros existentes. Las categorías sugeridas vigentes son: **Mano de obra, Energía eléctrica, Agua, Gas / Calefacción, Cama / Viruta, Transporte, Mantenimiento y Otros**. Alimento se registra en Bodega y vitaminas, medicinas, vacunas y sanidad en Control › Tratamientos; esas categorías no deben ofrecerse en el formulario de gastos.

La migración `0009_gastos_detalle.sql` agrega `cantidad numeric(12,3)`, `unidad text`, `precio_unit numeric(12,4)`, `proveedor text` y `obs text`, todos anulables para conservar filas anteriores. `monto` sigue siendo el total del gasto. La tabla mantiene la política admin-only de la migración 0005; ni las columnas nuevas ni las monetarias se exponen al operario.

### Sanidad y retiro

`sanidad(id, id_lote, fecha, tipo, producto, dosis, unidad, via, duracion_dias, hora, dias_retiro, fecha_fin_retiro, monto_usd, num_factura, obs, id_operacion, created_by, created_at)`. `fecha_fin_retiro` se calcula como fecha + días de retiro. Los tipos comunes son Tratamiento, Vacuna, Vitamina, Desinfección y Otro; el campo acepta texto para mantener flexibilidad. Todo usuario activo puede leer e insertar en lote activo; el operario debe enviar `monto_usd: null`. Solo admin puede leer monto mediante `v_sanidad_admin`, y actualizar o borrar. `v_retiro_sanitario` entrega el retiro vigente más largo por lote.

`autorizar_venta` individual conserva firma `(p_id_venta text,p_id_operacion uuid)` y ahora rechaza con `GRANJA: Retiro sanitario activo hasta dd/mm/aaaa` si el retiro incluye hoy. Al borrar filas de sanidad, la vista se actualiza al instante.

### Registro diario y bodega

Firma exacta: `registrar_diario(p_id_registro text,p_id_lote text,p_fecha date,p_consumo_alimento_lb numeric,p_tipo_alimento text default null,p_cantidad_bodega_lb numeric default null,p_agua numeric default null,p_temp_min_c numeric default null,p_temp_max_c numeric default null,p_obs text default null,p_id_operacion uuid default null) returns json`.

La RPC bloquea primero el lote, inserta diario y, si `p_cantidad_bodega_lb > 0`, crea una fila en `entregas_alimento` con el mismo UUID idempotente. El trigger 0007 calcula el costo promedio ponderado por tipo. Se valida saldo antes de emitir: `GRANJA: Solo hay N lb de <tipo> en bodega`. Como en la app de referencia, el consumo diario puede registrarse sin movimiento de bodega (por ejemplo, solo observación); la salida se crea cuando se marca y cuantifica la entrega desde bodega. La inserción del registro diario recibe UUID en la nueva columna `id_operacion`.

Ejemplo Server Action: `await supabase.rpc('registrar_diario', { p_id_registro, p_id_lote, p_fecha, p_consumo_alimento_lb, p_tipo_alimento: tipo || null, p_cantidad_bodega_lb: cantidad || 0, p_agua, p_temp_min_c, p_temp_max_c, p_obs, p_id_operacion })`. Reutilizar UUID oculto en reintentos.

### Autorización conjunta

Firma: `autorizar_ventas(p_ids text[],p_id_operacion uuid) returns json`. Requiere admin, todas las ventas en progreso y del mismo lote; bloquea lote antes de ventas, verifica aves acumuladas y retiro sanitario, y autoriza todo o nada. Idempotencia por UUID de autorización. Devuelve `{ok:true, ingreso_usd, vivas_restantes}`. La firma individual se mantiene.

### Borrados y registros

Admin puede borrar registros diarios, bajas, control de peso, pesajes preventa no asociados a venta, entregas, compras (un trigger impide dejar saldo negativo), gastos, sanidad, pagos y ventas no autorizadas. Para una venta autorizada se usa `anular_venta`, que conserva el historial y devuelve aves al conteo. Bajas y entregas recalculan el conteo/saldo al eliminarse. Las políticas de operación por lote requieren lote activo cuando corresponde.

`v_registros_lote` muestra movimientos del lote sin monto; `v_registros_lote_admin` agrega `monto_usd`. Incluye Diario, Baja, Peso, Preventa, Venta, Gasto, Sanidad y Entrega. El resumen es texto de presentación, no reemplaza la lectura de la tabla para ver detalle.

### Lógica de UI

- `lib/sanidad.ts`: `fechaFinRetiro(fecha, diasRetiro)` y `retiroActivo(registros, hoy)`; fecha fin inclusiva conforme al bloqueo en autorización.
- `lib/registros.ts`: `normalizarRegistros(filas)` conserva un monto únicamente si la vista lo entrega.
- `lib/ventas-lote.ts`: `totalVentasSeleccionadas(ventas)` redondea a centavos y `validarAvesSeleccionadas(ventas, avesVivas)` valida suma entera.
- Tipos RPC y modelos nuevos están en `lib/db/tipos.ts`.

### Pruebas manuales de la 0008

1. Como operario, insertar sanidad con monto nulo funciona; monto no nulo debe denegarse. Lectura de `monto_usd` directo debe ser denegada; admin usa `v_sanidad_admin`.
2. Crear un retiro de 3 días y autorizar una venta durante ese periodo: debe fallar con fecha DD/MM/AAAA. Repetir fuera del periodo debe autorizar.
3. Registrar diario sin entrega y verificar que no crea entrega. Registrar con tipo/cantidad menor que saldo crea entrega y recalcula costo con promedio ponderado. Repetir UUID no duplica. Exceder saldo muestra el error de stock definido arriba.
4. Seleccionar ventas de un mismo lote: autorización conjunta debe devolver suma de ingresos y vivas restantes; mezclar lotes, exceder vivas o incluir retiro activo debe revertir todas.
5. Como admin, borrar compra que produciría saldo negativo debe fallar. Borrar baja y comprobar aves vivas; borrar entrega y comprobar saldo; venta autorizada solo se anula, no se elimina.

## Nota de despliegue

Ejecutar migraciones en orden 0003, 0004, 0005 y después la semilla 0003. La migración 0005 reemplaza `aves_vivas` para descontar ventas autorizadas. Las funciones `aves_vivas` y RPC revocan ejecución a `public`/`anon` y conceden solo a `authenticated`.

## Ola A — preventa, merma y compras de alimento (migración 0006)

### Tablas y lecturas

- `pesaje_individual`: `id_registro`, `id_lote`, `fecha_pesaje`, `num_ave`, `peso_vivo_lb` (la columna generada `peso_vivo_g` usa 453.59237), `es_outlier`, `lote_faena`, `id_operacion`, `created_by`, `created_at`. Admin y operario activo leen; un usuario activo inserta en lote activo con `created_by=auth.uid()`; el autor puede borrar solo el mismo día y admin puede borrar cualquier registro. Para agrupar la muestra vigente de venta consulte los registros del lote con `lote_faena is null`; excluya `es_outlier=true`, promedie `peso_vivo_lb`.
- `ventas` añade `peso_vivo_ref_lb`, `peso_vivo_real`, `merma_lb`, `merma_pct`, `rendimiento_pct`. Estos campos, igual que peso y dinero, solo están en `v_ventas_admin`. `v_ventas_op` no proyecta datos de peso o dinero.
- `compras_alimento`: fecha, tipo, cantidad y unidad (`lb`/`bulto`), libras por bulto, cantidad_lb y costo_lb generados, costo_total, proveedor, obs, id_operacion y created_by. Solo admin puede leer/escribir. `v_bodega_alimento` entrega saldo por tipo (`compras - entregas`) a usuarios activos; `costo_promedio_lb` se entrega solo a admin.
- Compras usan `lb_por_bulto=100` como valor por defecto inicial; las pantallas deben permitir enviar el valor configurado de bulto.

### RPC y flujo

- `crear_venta(p_id_venta text,p_id_lote text,p_fecha date,p_aves int,p_peso numeric,p_precio numeric,p_forma text,p_cliente text default 'Consumidor final',p_id_operacion uuid default null,p_telefono text default null,p_lugar_entrega text default null,p_obs text default null,p_entregado boolean default false,p_pesos jsonb default null)`: mismos argumentos de la semana 5; `p_cliente` y `p_telefono` pueden omitirse o ser vacíos. Usa pesos preventa no atípicos y aún pendientes (`lote_faena is null`), promedio por aves vendidas como referencia real y asocia hasta `p_aves` pesajes. Sin muestra devuelve `peso_vivo_real=false` y merma/rendimiento reales nulos. Retorna `ingreso_usd`, `peso_vivo_real`, `merma_lb`, `merma_pct`, `rendimiento_pct`. Repetir UUID retorna `repetido=true`. El lote se bloquea primero con `FOR UPDATE`.
- `autorizar_venta(p_id_venta text,p_id_operacion uuid)`: admin. Conserva precio por defecto y actualiza `RENDIMIENTO_PCT` solo si `peso_vivo_real` y `0 < rendimiento_pct <= 150`.
- `registrar_bajas`, `registrar_cobro` y `anular_venta` mantienen las firmas de semanas previas.

Ejemplo desde una acción autenticada: `supabase.rpc('crear_venta', {p_id_venta, p_id_lote, p_fecha, p_aves, p_peso, p_precio, p_forma, p_cliente: cliente || 'Consumidor final', p_id_operacion})`. Conservar el UUID oculto ante reintentos. El subtotal esperado es `round(p_peso * p_precio, 2)`.

### Fórmulas y pruebas manuales

- Pesaje en gramos: `g / 453.59237`; con cinco válidos, clasificar atípico si la desviación absoluta porcentual del promedio válido supera `OUTLIER_DESV_PCT` (30 por defecto).
- Merma real: `peso_vivo - peso_entregado`; `% = merma / peso_vivo * 100`; rendimiento `peso_entregado / peso_vivo * 100`; valor = merma × precio. Semáforos `MERMA_VERDE=4`, `MERMA_ROJO=6`. Sin pesaje real no mostrar merma.
- Compra en bultos: `cantidad_lb = cantidad * lb_por_bulto`; `costo_lb = costo_total / cantidad_lb`. Saldo = compras_lb − entregas_lb.
- Con un usuario operario: verificar que `v_ventas_op` no contenga campos de peso/dinero y que la lectura de costos de `compras_alimento` sea denegada. Como admin: verificar costo derivado y saldo, crear venta con/sin muestra, reintentar UUID, autorizar y comprobar rendimiento; ejemplo subtotal: 6 + 9 lb = 15 lb; a $2/lb, $30.00.

## Contratos de la Ola B
Ver docs/contratos/ingresos.md (0010), docs/contratos/conversion.md (sin migración) y docs/contratos/cierre.md (0012). Tipos en lib/db/tipos-*.ts. Aplicadas en Supabase el 27/11/2026.

## Contratos de la Ola C
Ver docs/contratos/finanzas.md (0013 capital, aplicada 27/11/2026), oc-reportes.md, herramientas.md y parametros.md (sin migración). Tipos en lib/db/tipos-*.ts.
