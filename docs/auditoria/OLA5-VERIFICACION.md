# Verificación Ola 5

## Auditoría de hallazgos

| ID | Resuelto sí/no | Evidencia |
|---|---|---|
| A-01 | Sí | `supabase/migrations/0005_ventas.sql:16`: lee el lote, bloquea `lotes FOR UPDATE` y después bloquea la venta. |
| A-02 | Sí | `supabase/migrations/0005_ventas.sql:21,23-24`: la vista operativa y SELECT por columnas omiten `peso_pesado_lb` y `pesos_json`. |
| A-03 | Sí | `supabase/migrations/0005_ventas.sql:17`: `registrar_cobro` rechaza ventas anuladas. |
| A-04 | Sí | `supabase/migrations/0005_ventas.sql:4,16`: columna única `autorizacion_id_operacion`, comprobación y persistencia idempotente. |
| A-05 | Sí | `supabase/migrations/0005_ventas.sql:17`: valida UUID y forma de pago y asigna explícitamente `created_by=auth.uid()`. |
| A-06 | No | `supabase/migrations/0005_ventas.sql:21`: `v_ventas_op` sigue sin `security_invoker=true`; aún incluye teléfono y datos de contacto. |
| A-07 | Sí | `supabase/migrations/0005_ventas.sql:20`: escrituras de gastos exigen administrador y lote activo. |
| A-08 | Sí | `app/lotes/[id]/control/page.tsx:46`: formulario de bajas tiene un solo `IdOperacion`, alimentado por token recibido o UUID nuevo. |
| A-09 | Sí | `supabase/migrations/0005_ventas.sql:15`: valida aves, peso, precio, forma de pago y saldo al crear venta. |
| A-10 | Sí | `supabase/migrations/0003_operacion_diaria.sql:9-11`: revoca `PUBLIC, anon` y concede `authenticated` para `aves_vivas`. |
| B-01 | Sí | `lib/kpis.ts:34-63`; `tests/kpis.test.ts:22-32`: biomasa remanente y libras producidas con casos cerrado y activo. |
| B-02 | No | `supabase/migrations/0005_ventas.sql:16`: autorización actualiza `PRECIO_LB_DEFAULT`, pero no `RENDIMIENTO_PCT` según VEN-07. |
| B-03 | Sí | `lib/lotes.ts:75-90`; `tests/lotes.test.ts:79-87`: etapas y tramos aceptan parámetros configurables, incluido finalizador alterado. |
| B-04 | Sí | `app/lotes/[id]/ventas/actions.ts:16-20`: rechaza tokens inválidos y exige exactamente un peso válido por ave. |
| B-05 | No | `tests/kpis.test.ts:22-44` agrega pruebas de KPI y umbrales; no hay pruebas de integración de concurrencia/idempotencia contra RPC/PostgreSQL. |
| B-06 | No | `app/lotes/[id]/ventas/actions.ts:45,53,68` unifica repetición en ventas/cobros; no se encontró manejo equivalente en `app/lotes/[id]/alimento/actions.ts`. |

## Verificaciones locales

- `npm.cmd test`: correcto, 6 archivos y 72 pruebas aprobadas.
- `npx.cmd tsc --noEmit`: correcto al repetir después de `npm.cmd run build`; la primera ejecución falló porque `.next/types` aún no existía.
- `npm.cmd run lint`: correcto, 0 errores y 7 advertencias de variables sin uso.
- `npm.cmd run build`: correcto; compilación y rutas completadas, con advertencias de lint indicadas arriba.

## Ejecución en Supabase

No ejecutada. B-02 (ALTA) sigue pendiente, por lo que no se cumple la condición para aplicar SQL. No se ejecutó ningún archivo ni se hicieron consultas de verificación contra el proyecto `lyscfnnowvzvvlmscqug`.
