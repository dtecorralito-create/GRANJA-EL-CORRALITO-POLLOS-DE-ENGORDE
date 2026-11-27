# Contrato de conversión y diagnóstico productivo

## Fuente y permisos

Las pantallas consultan con `crearClienteServidor()` indirectamente por medio de `exigirUsuario()` y el cliente de sesión. RLS filtra los datos del lote. Ambas pantallas son de lectura y muestran solo información productiva; no consultan ventas, costos ni montos. El operario no recibe columnas de dinero en datos, props ni HTML.

## Conversión automática

`Control › Conversión` deriva semanas desde `registro_diario.consumo_alimento_lb`; cuando no hay consumo positivo de la semana, toma `v_entregas_alimento.cantidad_lb` como respaldo. Usa `control_peso.peso_prom_lb` más próximo al cierre de cada semana (máximo siete días de distancia), y `tabla_referencia` para calcular ICA esperado: suma del consumo por ave de los siete días / ganancia de peso de la curva. La conversión real es alimento semanal / ganancia de biomasa semanal, donde ganancia = (peso actual − peso de inicio) × aves conservadas entre ambos controles. Umbrales: `CONV_SEMANA_VERDE` y `CONV_SEMANA_ROJO` (10% y 20% por defecto); valores menores son mejores. No se crea tabla manual porque el flujo activo de Python es automático y recomienda corregir los registros de origen.

## Cómo va

Muestra mortalidad, peso contra curva, ICA, GDP, consumo diario contra referencia, días estimados al peso objetivo y biomasa. Umbrales salen de `parametros` con mismos valores predeterminados que `logica/seguimiento.py` y `logica/kpis.py`. No muestra el score compuesto financiero al operario. La ruta no escribe datos ni ejecuta RPC.
