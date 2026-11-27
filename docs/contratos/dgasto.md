# Contrato D — gastos compartidos y egresos

`gastos_compartidos` guarda una compra una sola vez; `gastos_lote.id_gasto_compartido` enlaza los cargos por lote. Solo admin puede consultar, registrar o borrar. La RPC `registrar_gasto_compartido` bloquea lotes ordenados por `id_lote`, exige estado Activo e idempotencia por `id_operacion`. El reparto predeterminado replica `logica/finanzas.py`: proporción de aves vivas; también admite partes iguales. Los montos se redondean a centavos y el residuo se asigna al último lote seleccionado.

La vista previa usa las mismas reglas puras. El gráfico presenta gastos registrados, alimento consumido/entregado valorizado con `v_entregas_alimento` y sanidad con costo, agrupados por categoría. `gastos_lote` conserva cada participación enlazada a la compra original para navegación entre lote y `/gastos`.

La migración 0015 debe aplicarse después de 0013. No ejecutada aquí.

