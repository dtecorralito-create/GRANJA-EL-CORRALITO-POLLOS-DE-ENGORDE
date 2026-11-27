# Contrato de reportes e informes

## Reportes por lote

La ruta `/lotes/[id]/reportes` requiere sesión activa y lee con el cliente SSR del usuario. RLS determina las filas visibles.
Incluye vista previa y CSV UTF-8 con BOM y separador `;`, además de PDF A4 horizontal con encabezado de Granja El Corralito.

Reportes disponibles: resumen del lote, ventas, deuda por cliente, gastos, ingresos extra, mortalidad, peso y consumo semanal, alimento/bodega, consumo diario y tratamientos.
Los reportes económicos solo se consultan para admin. Para operarios se usa `v_ventas_op`; nunca se solicitan columnas de peso o dinero de `v_ventas_admin`, ni se consultan gastos o ingresos.
Sanidad usa `v_sanidad_admin` para admin y `sanidad` para operario; `monto_usd` solo se solicita en la vista de administración.
Las entregas se leen de `v_entregas_alimento`, que entrega `costo_lb` nulo al operario.

## Comparación de lotes

`/informes` compara lotes activos y cerrados mediante aves vivas, vendidas, bajas, mortalidad, viabilidad, último peso promedio e ICA aproximado (alimento entregado dividido entre biomasa viva del control más reciente). El alimento entregado se incluye solo en presentación admin. Las consultas mantienen contexto del usuario y RLS.

No se requieren cambios de esquema ni funciones RPC. `lib/reportes-calculos.ts` mantiene los cálculos puros exportados y sus pruebas unitarias.
