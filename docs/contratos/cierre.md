# Contrato de cierre de lote

`cerrar_lote(p_id_lote text, p_fecha_cierre date, p_forzar boolean, p_id_operacion uuid)` es exclusivo de administración. Bloquea el lote, verifica ventas en progreso y aves vivas. Con `p_forzar`, registra el número de aves restantes en la foto como ajuste de cierre y fija vivas en cero. Guarda una foto económica inmutable en `cierres_lote`. UUID repetido devuelve `repetido: true`.

`reabrir_lote(p_id_lote text, p_motivo text, p_id_operacion uuid)` activa el lote y preserva las fotos y motivos de reapertura en el historial.

La foto incluye producción, mortalidad, peso promedio, ICA, ingresos autorizados y extra (si existe `ingresos_lote`), costo de alimento ponderado, sanidad, gastos, pollitos, utilidad y costo por libra. Dinero solo se consulta y entrega a administradores.
