# Contrato de ingresos extra

`ingresos_lote` contiene ingresos de menudencia, gallinaza y otros por lote. Solo administradores activos pueden leerlos. No hay abonos parciales en el flujo de la app de referencia: `pagado` representa el estado completo del ingreso.

Campos monetarios: `precio_unit`, `total`, `forma_pago`, `pagado`; además fecha, tipo, descripción, cliente, cantidad, unidad, número de factura, observación, `id_operacion` único y `created_by`.

- `registrar_ingreso_extra(...)`: solo admin, valida lote activo, bloquea el lote con `FOR UPDATE` e inserta con idempotencia por `id_operacion`. Reintento devuelve `{ok:true,repetido:true}`.
- `borrar_ingreso_extra(p_id_ingreso)`: solo admin, borra ingreso de lote activo.
- `v_ingresos_extra_por_lote`: solo admin; devuelve `total_ingresos_extra` y `por_cobrar` agrupados por lote, para integrar al balance.

La app de referencia usa total manual si es mayor que cero; en otro caso calcula cantidad × precio unitario, redondeado a dos decimales. Al ingresar total manual y cantidad positiva, el precio unitario persistido se deriva del total.
