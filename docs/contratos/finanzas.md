# Contrato de Kárdex y Capital (0013)

`capital_movimientos` registra aportes, retiros, devoluciones, préstamos recibidos/pagados e ingresos extra. Sus datos y montos son exclusivos de administradores activos mediante RLS. `id_operacion` es único para evitar duplicar un envío.

Kárdex arma el flujo de caja con ventas autorizadas, pagos realmente recibidos, ingresos extra cobrados, compras de alimento, pollitos, sanidad, gastos pagados y movimientos de capital. Se exporta UTF-8 con BOM y separador `;`.

Capital presenta movimientos y el resumen neto solicitado: aportes + utilidad de lotes cerrados − retiros del dueño. No se ejecutó esta migración en Supabase.
