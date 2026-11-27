# Contrato de herramientas

## Calculadora y guías

- `/calculadora` lee `tabla_referencia`, lotes activos, bajas y parámetros con el cliente SSR de la sesión después de `exigirUsuario()`.
- Las aves vivas se leen con `aves_vivas(p_id_lote)`; no se consultan columnas protegidas de ventas.
- El consumo diario usa interpolación lineal de `consumo_dia_lb` por genética y edad, extrapolando con la última pendiente, igual que `Referencia.consumo` en la aplicación Streamlit. El total multiplica consumo por ave por aves vivas para cada día hasta el objetivo.
- El cálculo libre permite capturar aves, edad actual y día objetivo. Un bulto se toma de `parametros.BULTO_LB` (100 lb por defecto). Convierte usando 453.59237 g por libra.
- `/guias?lote=<id>` usa el lote activo para destacar la etapa conforme al día de crianza; los textos son orientación general y no sustituyen la evaluación veterinaria.

## Avisos

- `/avisos` calcula cada carga desde tablas/vistas con RLS: sacrificio a 7, 3, 1 días y el día señalado; falta de control de peso semanal; mortalidad diaria superior a `max(3, aves_vivas * 0.005)`; tratamientos de hoy; retiros sanitarios vigentes; y bodega bajo dos veces `ALIMENTO_DIAS_MIN` días de consumo (3 días por defecto).
- Los saldos de cobro solo se consultan como admin desde `v_ventas_admin` y `pagos_venta`. Operarios no consultan ni reciben campos monetarios.
- Prioridad ordenada: alta, media e informativa. Cada aviso lleva un destino resolutivo.
- `generarAvisos` es función pura. `contarAvisos` cuenta alertas ya calculadas y puede ser integrada por la navegación.
