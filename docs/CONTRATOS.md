# Contratos de base de datos — semanas 3 a 5

Todas las consultas normales se hacen con el cliente SSR del usuario. No usar la clave service role. Las funciones SECURITY DEFINER comprueban `usuario_activo()` o `es_admin()` internamente.

## Lecturas y permisos

- `registro_diario`, `control_peso`: admin y operario activo pueden leer; crean filas propias en lotes activos; pueden editar/borrar las propias en lotes activos. Admin también puede gestionar filas de otros.
- `bajas`: ambos roles leen; no hay inserción directa; solo `registrar_bajas`. Admin puede borrar filas en lote activo.
- `parametros`, `tabla_referencia`: usuario activo lee; solo admin escribe.
- `entregas_alimento`: lectura mediante `v_entregas_alimento`; el operario recibe `costo_lb = null` y escribe con costo cero. Admin ve costos y gestiona en lotes activos.
- `ventas`: lectura operativa mediante `v_ventas_op`, que omite precio e ingreso. Usuario activo crea ventas en progreso; admin autoriza o anula mediante funciones. El operario solo actualiza la entrega de su venta en progreso.
- `pagos_venta`, `gastos_lote`: solo admin. El pago inicial de contado se inserta dentro de `crear_venta`.
- `v_lotes_resumen`: conteos y aves vivas, sin datos monetarios.

## RPC

Todas retornan JSON `{ok:true,...}`. Las operaciones repetidas responden `{ok:true,repetido:true}`.

- `registrar_bajas(p_id_lote text,p_fecha date,p_cantidad int,p_motivo text,p_pesos numeric[] default null,p_obs text default null,p_id_operacion uuid)`: usuario activo. Bloquea lote y limita las bajas a aves disponibles. Error: `GRANJA: Solo hay % aves vivas en el lote %`; también lote inexistente/cerrado y cantidad inválida.
- `crear_venta(p_id_venta,p_id_lote,p_fecha,p_aves,p_peso,p_precio,p_forma,p_cliente,p_id_operacion)`: crea venta y pago automático para efectivo/transferencia. El retorno incluye `ingreso_usd`.
- `autorizar_venta(p_id_venta,p_id_operacion)`: admin; bloquea el lote y valida existencia de aves. Error de tope idéntico a bajas.
- `registrar_cobro(p_id_venta,p_monto,p_fecha,p_forma,p_id_operacion)`: admin; el lote puede estar cerrado; error `GRANJA: El cobro supera el saldo %`.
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

## Pruebas manuales en Supabase

1. En un lote activo con 100 aves, ejecutar bajas por 60 con UUID `...001`; ejecutar después otra baja por 50 (UUID distinto): debe fallar con `GRANJA: Solo hay 40 aves vivas...`.
2. Repetir exactamente la operación de bajas usando el UUID `...001`: debe retornar `repetido:true` y no insertar más filas.
3. Crear una venta en progreso y llamar `autorizar_venta` dos veces: la segunda debe retornar `repetido:true`; `v_lotes_resumen.aves_vivas` solo descuenta una vez.
4. Registrar cobro con UUID propio y repetir la misma RPC/UUID: la segunda respuesta debe ser repetida y el saldo no variar.
5. Iniciar como operario: `select * from v_ventas_op` no contiene `precio_usd_lb` ni `ingreso_usd`; `v_entregas_alimento.costo_lb` es nulo. Leer la tabla directa de entregas no concede columna `costo_lb`.

## Nota de despliegue

Ejecutar migraciones en orden 0003, 0004, 0005 y después la semilla 0003. La migración 0005 reemplaza `aves_vivas` para descontar ventas autorizadas.
