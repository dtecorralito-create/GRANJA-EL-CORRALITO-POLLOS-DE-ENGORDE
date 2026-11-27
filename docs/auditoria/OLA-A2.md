# Auditoría de la Ola A2

Revisión de código contra `docs/PLAN-OLA-A2.md`. No se ejecutó SQL en Supabase; la aplicación de migraciones queda a cargo de Claude.

| Punto del dueño | Estado | evidencia |
|---|---|---|
| Menú lateral en escritorio e inferior en celular, sin navegación redundante | Corregido | `components/layout/AppShell.tsx:13`, `app/globals.css:20,27,29`, `app/lotes/[id]/layout.tsx:10`. Se eliminó la etiqueta repetida del lote y el cierre de sesión duplicado en sidebar; en celular las pestañas del lote envuelven en vez de desbordarse. |
| Nombre del lote una sola vez | Corregido | `app/lotes/[id]/layout.tsx:10`, `components/layout/AppShell.tsx:13`. |
| Usuarios y Cerrar sesión en Más | Cumple | `app/mas/page.tsx:6`. El sidebar ya no duplica Cerrar sesión. |
| Sin caracteres rotos ni entidades HTML visibles | Cumple en código revisado | Búsqueda `rg` de `�` y entidades en `app`, `components`, `lib`, migraciones y contrato: sin coincidencias. Los mensajes de servidor usan prefijo `GRANJA:`. |
| Inicio admin con indicadores y gráficas arriba | Cumple | `app/page.tsx:97-106`; datos desde lotes, ventas, gastos, sanidad, control de peso, diario y tabla de referencia. |
| Ficha con bento y dos gráficas reales | Cumple | `app/lotes/[id]/page.tsx:20-60`; 4 métricas y series de `control_peso`, `tabla_referencia`, `registro_diario` y `bajas`. |
| Ventas en tabla/tarjetas, detalle, autorización individual/conjunta con total, borrado admin | Cumple | `components/venta/lista-ventas.tsx:24-35`; acciones protegidas en `app/lotes/[id]/ventas/actions.ts:61-113`. |
| Registros por tipo, detalle completo y borrado admin | Cumple | `app/registros/page.tsx:6-40`, `app/registros/[tipo]/[id]/page.tsx:5-67`, `app/registros/actions.ts:19-39`; tarjeta hasta 1024 px para evitar tablas estrechas. |
| Diario descuenta bodega con saldo en vivo | Cumple | `app/lotes/[id]/control/diario/page.tsx:19-34`, `app/lotes/[id]/control/diario/actions.ts:10-48`; lee saldo y llama RPC `registrar_diario`. La salida se hace al indicar cantidad entregada desde bodega, como especifica el contrato. |
| Compras con precio y promedio ponderado por tipo | Cumple | `app/lotes/[id]/alimento/page.tsx:16-34`, `app/lotes/[id]/alimento/actions.ts:15-29`; usa libras por bulto/costo total y la vista de bodega. |
| Gastos con N.º factura, sin Alimento/Sanidad | Corregido | `app/lotes/[id]/gastos/page.tsx:10-37`, `components/gastos/FormularioGasto.tsx:14-28`; categorías excluyen ambos conceptos. |
| Tratamientos con monto solo admin y días de retiro | Cumple | `app/lotes/[id]/control/tratamientos/page.tsx:16-40`; monto se consulta desde `v_sanidad_admin` solo para admin; guardar y borrar en acciones de tratamientos. |

## Seguridad revisada

- Acciones de escritura revisadas empiezan con `exigirUsuario`; operaciones normales usan el cliente SSR del usuario. Admin se exige explícitamente para borrar y para acciones monetarias.
- Operario: ventas consultan `v_ventas_op`; registros usan `v_registros_lote`; sanidad no consulta ni proyecta `monto_usd`; compras y gastos son solo admin. Las vistas/proyecciones controlan datos monetarios.
- Los formularios revisados incluyen `id_operacion`; las RPC de diario, compras, ventas, tratamientos, gastos y cobros respetan el campo. `borrarRegistro` y borrados directos son idempotentes por naturaleza o se apoyan en las reglas/RLS.
- Se comprobó protección admin para borrado de ventas no autorizadas, gastos, sanidad y registros. Ventas autorizadas se anulan, conservando historial.

## Hallazgos y correcciones

| Severidad | Hallazgo | Corrección |
|---|---|---|
| Alto | `gastos_lote` no tenía columnas para cantidad, unidad, precio unitario, proveedor ni observación; se concatenaban a la descripción. | Creada migración repetible `supabase/migrations/0009_gastos_detalle.sql`; escritura y presentación usan columnas reales; tipos y contrato actualizados. |
| Medio | Ficha repetía el identificador del lote en barra lateral/cabecera y Cerrar sesión aparecía fuera de Más. | Quitados ambos duplicados de `components/layout/AppShell.tsx`; se conserva Cerrar sesión en `app/mas/page.tsx`. |
| Medio | Las pestañas del lote permitían desplazamiento horizontal en celular y Registros mostraba tabla desde 768 px. | Pestañas envuelven en pantallas angostas; Registros usa tarjetas hasta 1024 px. |
| Bajo | Lint presenta cuatro avisos preexistentes de variables sin uso en acciones de alta/edición de lote. | No relacionados con A2; no se modificaron. |

## Verificaciones

- `npm.cmd test`: 117 pruebas aprobadas.
- `npx.cmd tsc --noEmit`: aprobado al ejecutarse después de finalizar el build. La ejecución concurrente inicial leyó `.next/types` mientras Next lo regeneraba y falló transitoriamente.
- `npm.cmd run lint`: aprobado, 0 errores y 4 avisos preexistentes.
- `npm.cmd run build`: aprobado.
- La migración 0009 no se aplicó a Supabase por instrucción; aplicar 0008 y después 0009 antes de usar esas columnas en producción.
