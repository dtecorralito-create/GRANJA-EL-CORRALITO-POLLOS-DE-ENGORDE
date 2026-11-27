# Guía de diseño — Granja El Corralito (especificación del dueño, 26/11/2026)

Actúa como Arquitecto de Frontend Senior y Diseñador UI/UX de SaaS y ERPs de alta productividad (estilo Linear, Stripe Dashboard y Raycast). Stack: Next.js App Router, Tailwind CSS, lucide-react, shadcn/ui y Recharts.

> Adaptaciones de Claude para producción:
> - **DATOS REALES** de Supabase, nunca de prueba. Si no hay datos, se muestra un estado vacío claro.
> - En celular el desenfoque se reduce (`backdrop-blur-sm` o ninguno) para que la app no vaya lenta.
> - El operario nunca ve dinero.

## 1. Sistema visual (cristal profesional + shadcn)
- **Fondo general:** degradado muy sutil gris azulado: `bg-gradient-to-br from-slate-100 via-blue-50/40 to-slate-200/70`.
- **Tarjetas de cristal:** `bg-white/75 backdrop-blur-md border border-white/60 shadow-sm rounded-xl`.
- **Tipografía y densidad:**
  - diseño compacto orientado a la productividad;
  - `tabular-nums` en todos los números, fechas y porcentajes;
  - sin redundancias: el nombre del lote aparece una sola vez, en la cabecera.
- **Iconos:** lucide-react en el menú, los botones y las tarjetas.

## 2. Estructura del layout
- **Computadora (≥ 1024 px):** barra lateral izquierda fija de 240 px, oscura (`bg-slate-900/95 backdrop-blur-lg text-slate-300`), con iconos de Lucide.
  - Menú general: Inicio, Diario, Ventas, Registros, Más.
  - Dentro de un lote, la sección del lote: Ventas, Gastos, Ingresos, Control, Gestión.
- **Celular:** barra inferior fija con iconos y etiqueta; la sección del lote se muestra como pestañas compactas.
- **Cabecera del lote:**
  - código del lote (por ejemplo, `LOTE-2026-11-26-COBB-500`) y el subtítulo `Raza: Cobb 500`;
  - badge esmeralda `• Activo`;
  - botón secundario `Editar lote` y botón primario `Registrar diario`.

## 3. Ficha del lote (cuadrícula de 4 columnas)
Cuadrícula `grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4`:
- **Aves vivas:** `306 / 306`, badge `100%` en verde suave y pie con `Densidad: N aves/m²`.
- **Mortalidad / bajas:** el total, un badge con el % y el texto `Sin bajas en las últimas 24 h` (o las de las últimas 24 h).
- **Etapa y progreso:**
  - `Día X de N` con la etapa y los días que faltan;
  - barra segmentada por colores de las 4 etapas (Preinicial, Inicial, Engorde, Finalizador) con un indicador circular de la posición actual;
  - texto `Pasa a Inicial en N días`.
- **Ubicación y fechas:** galpón, fecha de ingreso y sacrificio estimado, con iconos.

## 4. Gráficos (2 columnas, Recharts)
Fila `grid-cols-1 lg:grid-cols-2 gap-4`:
- **Curva de crecimiento:** `LineChart` minimalista de peso real (g), en línea sólida oscura, frente al estándar Cobb 500 (g), en línea punteada gris. Sin cuadrícula vertical y con un tooltip limpio.
- **Consumo de alimento y bajas:** `ComposedChart` o `BarChart` de los últimos 7 días, con barras redondeadas arriba (`radius={[4, 4, 0, 0]}`).

## 5. Entrega
- Código completo y modular, sin marcadores ni comentarios del tipo "resto del código aquí".
- Componentes limpios y tipados en TypeScript (`.tsx`).
