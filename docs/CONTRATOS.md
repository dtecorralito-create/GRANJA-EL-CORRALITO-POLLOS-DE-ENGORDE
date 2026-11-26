# Contratos de base de datos — semanas 3 a 5

Todas las consultas normales se hacen con el cliente SSR del usuario. No usar la clave service role. Las funciones SECURITY DEFINER comprueban `usuario_activo()` o `es_admin()` internamente.

## Lecturas y permisos

- `registro_diario`, `control_peso`: admin y operario activo pueden leer; crean filas propias en lotes activos; pueden editar/borrar las propias en lotes activos. Admin también puede gestionar filas de otros.
- `bajas`: ambos roles leen; no hay inserción directa; solo `registrar_bajas`. Admin puede borrar filas en lote activo.
- `parametros`, `tabla_referencia`: usuario activo lee; solo admin escribe.
- `entregas_alimento`: lectura mediante `v_entregas_alimento`; el operario recibe `costo_lb = null` y escribe con costo cero. Admin ve costos y gestiona en lotes activos. La vista usa el propietario porque debe consultar `costo_lb`, cuya lectura directa está revocada al operario; el filtro explícito `usuario_activo()` y la proyección de costo nulo para no-admin limitan lo expuesto. Se revoca acceso a `public` y `anon`.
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

## Nota de despliegue

Ejecutar migraciones en orden 0003, 0004, 0005 y después la semilla 0003. La migración 0005 reemplaza `aves_vivas` para descontar ventas autorizadas. Las funciones `aves_vivas` y RPC revocan ejecución a `public`/`anon` y conceden solo a `authenticated`.
