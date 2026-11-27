# Auditoría y correcciones — Ola A

Revisión de código y documentos: 26/11/2026. Se revisaron las ocho brechas P1 de `docs/BRECHAS.md` §E, los cinco comentarios del dueño de §C, navegación, acciones, campos numéricos, totales, seguridad del operario y costo de entregas.

## Brechas P1

| Brecha P1 | Estado | Evidencia |
|---|---|---|
| Accesos separados a bajas, peso semanal y preventa | Resuelta | `app/lotes/[id]/page.tsx` enlaza a `/control/mortalidad`, `/control/pesos` y `/control/preventa`; `components/ui/index.tsx` mantiene pestañas de control. |
| Aves editables en venta | Resuelta | `components/venta/formulario.tsx` usa `CampoNumero`, `inputMode="numeric"` y estado editable; no depende de `Contador`. |
| Subtotal en vivo | Resuelta | `components/venta/formulario.tsx` calcula `totalVenta` y muestra “Total a cobrar” con `aria-live="polite"`. |
| Pesaje preventa, atípicos y vínculo a venta | Resuelta | `app/lotes/[id]/control/preventa/page.tsx`, `actions.ts`, `lib/preventa.ts` y migración `0006_preventa_merma_alimento.sql`; la RPC 0006 asocia pesajes no atípicos a la venta. |
| Merma y rendimiento real | Resuelta | `components/venta/formulario.tsx` calcula y muestra merma solo con promedio preventa; `0006` persiste variables en `ventas`, solo expuestas por vista admin. |
| Compra alimento por bulto/lb y costo total | Resuelta | `components/alimento/FormulariosAlimento.tsx` captura cantidad, unidad, libras por bulto y costo total; `0006` deriva lb y costo unitario. |
| Formularios cortos por tarea | Parcial | Hay páginas separadas `control/diario`, `mortalidad`, `pesos`, `preventa`; las páginas de venta y alimento aún agrupan captura e historial/compra y entrega respectivamente. |
| Cliente opcional y teléfono no requerido | Resuelta | `components/venta/formulario.tsx` rotula cliente opcional y teléfono aparece opcional en “Más datos”; `crear_venta` admite valores vacíos. |

## Comentarios del dueño (§C)

1. Bajas/pesos: resuelto en accesos rápidos de la ficha y rutas propias de mortalidad y pesos.
2. Precio alimento: compra total y costo derivado ya existen; corregido costo faltante en entrega mediante 0007.
3. Campo editable, cliente opcional y subtotal: resueltos en el formulario actual de venta.
4. Peso semanal separado de preventa: resuelto con rutas y capturas independientes; venta consume la muestra preventa.
5. Vistas/campos faltantes: parcial por alcance; siguen pendientes módulos P2/P3 listados en `BRECHAS.md` (sanidad, ingresos extra, conversión completa, informes, etc.).

## Seguridad, navegación y hallazgos

- Acciones de servidor revisadas empiezan con `exigirUsuario`; operaciones normales usan `supabase` de la sesión. Uso de admin se limita al módulo de usuarios.
- En venta, vistas separan `v_ventas_op`/`v_ventas_admin`; campos monetarios y de peso se cargan/renderizan solo para admin. Formularios de alimento no pasan compras ni costos al operario.
- IDs idempotentes: `IdOperacion` está presente en formularios de venta, cobro, compra, entrega, pesaje y bajas; RPC críticas usan UUID único. En acciones auxiliares no RPC (marcar entrega/borrar venta) no se requiere clave RPC.
- Navegación interna encontrada apunta a rutas existentes; `#` se usa solo para destinos explícitamente deshabilitados “Próximamente”, no como enlace operativo.
- Hallazgo alto corregido: entregas ingresadas por operario guardaban `costo_lb` nulo/cero aunque hubiera compras. `supabase/migrations/0007_costo_entregas.sql` fuerza en trigger el promedio ponderado por tipo, ignora el dato cliente y deja nulo sin compras; política de inserción permite el valor impuesto. Función con `SECURITY DEFINER`, `search_path` fijo y ejecución revocada a `public`/`anon`.
- Tipos existentes en `lib/db/tipos.ts` ya reflejan `EntregaAlimento.costo_lb: number | null` y los tipos de compra/preventa/merma; no hizo falta editarlos.
- Hallazgo medio: siguen rutas de ingresos y gestión con contenido “próximamente” (brechas P2/P3); sin enlaces rotos. Hallazgo bajo: utilidades `Contador` y `PesosPorAve` permanecen en componentes compartidos, pero no son la entrada de cantidad de bajas ni aves de venta auditadas.

## Verificación

`npm.cmd test`: correcto, 13 archivos y 97 pruebas. `npx.cmd tsc --noEmit`: correcto. `npm.cmd run lint`: correcto, con cuatro avisos preexistentes de variables no usadas en acciones de lote nuevo/edición. `npm.cmd run build`: correcto; compiló y generó todas las rutas.
