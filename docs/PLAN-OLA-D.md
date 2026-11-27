# Plan Ola D — Legibilidad, alimentación, KPIs completos, score, PDF en tablas y reparto de compras

Origen: prueba del dueño, 27/11/2026. La app actual (`granja-pollos-web`, con `logica/kpis.py`, el score, `logica/alimentacion.py` y el reparto) manda en todas las fórmulas.

## 5 agentes en paralelo (cada uno con sus propios archivos)

1. **D-UI (legibilidad)**
   - Corregir en TODA la app el texto transparente, blanco o gris claro, hasta cumplir el contraste AA.
   - Que se vean los últimos botones al confirmar una venta en el celular: el panel debe poder desplazarse y los botones no deben quedar bajo la barra inferior.

2. **D-ALIMENTACIÓN**
   - "Cuánto darles" muestra SIEMPRE la tabla de referencia, aunque la bodega esté vacía.
   - Las libras esperadas salen del peso de la curva en el día de salida que elija el dueño (por ejemplo, 26 días → peso promedio del día 26), como en `logica/alimentacion.py`.
   - Tabla de referencia **editable por el admin**.
   - Quitar de Pesos el enlace "Ir a pesaje preventa".
   - **Tarjeta del lote** (en Inicio y en la lista de lotes):
     - aves vivas sobre las iniciales (por ejemplo, 304 de 306);
     - bajas acumuladas;
     - **comida de hoy en lb**;
     - **peso esperado de hoy** según la tabla de referencia;
     - **libras esperadas al sacrificio**;
     - **fecha de sacrificio** y **días que faltan para cerrar el lote**.

3. **D-KPIS (indicadores, gráficos y score)**
   - **Producción:**
     - viabilidad (00.00 %);
     - conversión;
     - alimento por libra ($00.00);
     - libras de pollo en pie;
     - merma de ayuno y aliñado (00.00 lb);
     - mortalidad (00.00 %);
     - engorde por día (00.00 lb y 0000 g);
     - uniformidad.
   - **Finanzas:**
     - costo por libra producida (pollito, alimento, gastos y sanidad);
     - rentabilidad;
     - costo de alimento (%);
     - punto de equilibrio (aves y precio);
     - dólares recuperados por dólar invertido;
     - margen por libra;
     - costo por ave;
     - costo de alimento por ave;
     - precio mínimo de venta, con el % de ganancia definido en Parámetros.
   - **Gráficos:**
     - biomasa desde el día 0;
     - peso real contra el esperado, en líneas con leyenda;
     - mortalidad acumulada, en puntos;
     - pastel de distribución de costos con su tabla de montos.
   - **Score del lote:** la calificación de la app actual, con su desglose.
   - Migración 0014: parámetro del margen objetivo, si falta.

4. **D-PDF (reportes en tablas)**
   - Los PDF de Reportes, Informes y Registros pasan a tener **tablas con bordes, encabezados y subtotales**, no texto suelto.
   - Se permite instalar `jspdf-autotable`.

5. **D-COMPRAS (egresos y reparto)**
   - En Gastos y compras, un **gráfico de pastel por categoría con montos**, que incluya alimento y sanidad.
   - **Compras compartidas entre lotes activos:** se registra una vez y se reparte entre los lotes, como en la app actual (por aves, en partes iguales u otro criterio que use esa app).
   - Migración 0015.

## Cierre
- Unir el trabajo de los 5 agentes.
- Claude aplica la 0014 y la 0015 y verifica la RLS.
- Pruebas y build.
- Push y prueba del dueño.
