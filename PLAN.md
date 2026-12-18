# Plan — Calculadora de inversión (solo superadministrador)

## Objetivo
Una calculadora para planear un lote (o lo que falta de un lote activo). Debe decir:
- cuánto hay que invertir, separado por concepto (pollitos, alimento por etapa, mano de obra y otros);
- el peso real esperado después de la merma;
- el retorno de la inversión (ROI) según cuántas aves se vendan, a qué precio y si se venden vivas o procesadas.

Página nueva: `/calculadora/inversion`. Solo la ve el superadministrador. La calculadora actual de alimento no cambia.

## Qué tendrá

**1. Datos del lote**
- Se elige un lote activo o "cálculo libre". Con un lote, toma sus aves vivas, el día actual y la genética.
- Campos editables:
  - aves;
  - día de sacrificio;
  - mortalidad esperada (%);
  - precio del pollito (solo en "cálculo libre").

**2. Alimento por etapa**
- Calcula las libras de cada etapa con la curva de referencia: Preinicial, Inicial, Engorde y Finalizador.
- Por cada etapa:
  - eliges el tipo de alimento a comprar;
  - pones el precio por bulto o por libra (se llena con el costo promedio de bodega);
  - ves las libras necesarias, los **bultos a comprar** y el costo;
  - se descuenta lo que ya hay en bodega.
- Una fila opcional para **maíz quebrado**: libras y precio.

**3. Otros costos**
- Mano de obra: monto por semana o total.
- Transporte, sanidad y vacunas, cama, gas, luz y agua, y otros.
- Con un lote elegido, muestra aparte lo **ya gastado**, tomado de los gastos reales.

**4. Peso y merma**
- Peso vivo esperado por ave el día de sacrificio, según la curva o el último pesaje proyectado.
- Merma editable, con estas opciones:

  | Opción | Merma |
  |---|---|
  | Con menudencias | 20–23 % |
  | Canal limpia | 25–28 % |
  | Merma real de tus ventas procesadas | Promedio de tus ventas |

- Resultado: libras vivas, libras procesadas y merma en libras por pollo y por lote.

**5. Venta y retorno**
- Varias filas de escenario: cantidad de aves, **vivo o procesado**, y precio por libra.
- Por fila: ingreso, ganancia y ROI. También el ROI total del lote.
- Precio mínimo por libra para no perder, en vivo y procesado. Precios con ganancia del 20 %, 30 % y 40 %.
- Mensaje sencillo: si conviene o no.

## Fases
1. **Cálculos y pruebas.** Archivos: `lib/calculadora-inversion.ts` y `tests/calculadora-inversion.test.ts`.
   - Funciones: inversión por concepto, alimento por etapa y bultos, merma, escenarios de venta y ROI.
   - *Cómo se comprueba:* pruebas con números hechos a mano.
2. **Página y formulario.** Archivos: `app/calculadora/inversion/page.tsx` (lee curva, bodega, costos y lotes) y `components/herramientas/CalculadoraInversion.tsx`.
   - *Cómo se comprueba:* `tsc`, lint, build y revisión de los datos de un lote real.
3. **Acceso.** Enlace en el menú lateral y en "Más", solo para el superadministrador; la página rechaza a cualquier otro usuario.
   - *Cómo se comprueba:* un administrador normal no ve el enlace ni puede abrir la página.

No se necesitan cambios en la base de datos: solo lee lo que ya existe y no guarda nada.
