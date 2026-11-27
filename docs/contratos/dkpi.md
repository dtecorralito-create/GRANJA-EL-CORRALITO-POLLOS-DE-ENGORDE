# Contrato de indicadores y score de lote

`app/lotes/[id]/resumen` calcula KPIs productivos para ambos roles. La sección financiera solo se consulta y renderiza para `admin`; el operario nunca recibe importes, precios ni costos en consultas, props o HTML.

Las ventas autorizadas se leen de `v_ventas_admin` para administrador y `v_ventas_op` para operario. Para la segunda vista faltan deliberadamente precio, peso cliente y peso vivo; la fórmula operativa usa solo conteos, mortalidad y producción estimable. Costos se leen únicamente desde vistas/tablas admin con el cliente de sesión.

`MARGEN_OBJETIVO_PCT` se incorpora por migración 0014 con valor semilla 20. El precio mínimo recomendado es costo por libra producida × (1 + porcentaje/100). La edición del parámetro se realiza en la pantalla general de parámetros existente.

La escala del score replica `logica/kpis.py`: RENT 25, ICA 20, VIAB 15, COSTO_LB 15, MARGEN_LB 10, PESO 10 y PCT_ALI 5. Para cada valor, la función `puntos_` interpola linealmente entre 0 puntos en dos tramos malos y 100 en el umbral verde. Niveles: 85 Excelente, 70 Bueno, 55 Regular, 40 Deficiente; menor Malo. El score del operario oculta el desglose financiero y muestra solo la nota.

Merma usa exclusivamente ventas autorizadas con `peso_vivo_real=true`; sin preventa real se muestra “Sin datos”. Uniformidad usa pesajes individuales válidos: coeficiente de variación muestral y porcentaje dentro de ±10 % del promedio.
