# Contrato D — Alimentación, referencia y tarjeta

## Datos vigentes

La lectura y escritura se hacen con el cliente del usuario después de `exigirUsuario`; `tabla_referencia` es legible por usuario activo y editable solo por admin vía RLS. No se consultan campos monetarios.

La migración 0003 desplegada en esta rama define `tabla_referencia(genetica, edad_dias, peso_lb, consumo_dia_lb, consumo_acum_lb)`. La app Streamlit fuente usa `consumo_dia_lb_ave` y muestra acumulados derivables; la pantalla convierte `consumo_dia_lb` de lb/ave a g/ave. No modificar columnas de la tabla existente desde la aplicación. La conversión de esquema a `consumo_dia_lb_ave` requiere una migración aparte aprobada.

## Cálculo

`lib/dalim-calculos.ts` interpola linealmente peso y consumo entre edades disponibles. El plan suma desde el día actual inclusive hasta `dias_objetivo`, multiplicando consumo por ave por aves vivas actuales y dividiendo bultos por `BULTO_LB`. La simulación de días no cambia el lote. El peso de sacrificio es la referencia del día objetivo por aves vivas.

## Administración

`/referencia` exige perfil admin para editar. Guarda filas con RLS, acepta edades y cifras editables, permite agregar o borrar filas, confirma antes de guardar y restaurar. La restauración reproduce los puntos diarios 0–49 del SQL semilla de la app usada.

## Tarjeta

`TarjetaLoteConDatos` añade proyección de consumo y pesos desde la curva. Para integrarla en `app/page.tsx`, el dueño/Claude debe reemplazar el import `@/components/TarjetaLote` y cambiar `<TarjetaLote key={lote.id_lote}` por `<TarjetaLoteConDatos key={lote.id_lote}`.
