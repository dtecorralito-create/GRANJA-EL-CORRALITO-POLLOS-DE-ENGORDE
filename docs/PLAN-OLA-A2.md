# Plan Ola A2 — Rediseño profesional + correcciones del dueño

Origen: prueba del dueño, el 26/11/2026, con capturas, y su especificación de diseño, pegada en el chat y guardada en `docs/DISENO.md`.

## Decisiones
- **Fuera:** GSAP, Lenis, React Bits y la skill de Remotion (no se notaban). Se desinstalan y se borran de `AGENTS.md`.
- **Dentro, como sistema de diseño:**
  - shadcn/ui, lucide-react (iconos) y Recharts (ya instalado);
  - estilo "cristal" sobrio (Linear/Stripe): degradado gris azulado, tarjetas `bg-white/75 backdrop-blur-md`, números `tabular-nums` y diseño compacto.
  - En celular el desenfoque se reduce para que no vaya lento.
- **Menú:**
  - en computadora, barra **lateral** fija de 240 px, oscura, con iconos;
  - en celular, barra **inferior**;
  - el nombre del lote sale **una sola vez**.

## Fase 1 (2 agentes en paralelo)
1. **BASE-DISEÑO:**
   - instala shadcn/ui y lucide-react;
   - tokens de cristal y componentes Card, Badge, Button, Table, Sheet (detalle), Dialog (confirmar) y Checkbox;
   - estructura de la app con lateral en computadora e inferior en celular, que reemplaza la barra vieja "Lotes / Control Próximamente";
   - corrige el texto "Cerrar sesi�n" (codificación);
   - "Administrar usuarios" y "Cerrar sesión" pasan a **Más › Administración**;
   - quita GSAP y Lenis del código.
2. **DB (migración 0008):**
   - `gastos_lote.num_factura`;
   - tabla `sanidad` (tratamientos con dosis, vía, días de retiro y **monto**);
   - el registro diario **descuenta el alimento de la bodega**: su consumo crea la salida con el costo promedio ponderado por tipo de alimento (etapa);
   - borrado como admin en todos los registros;
   - venta: autorización en conjunto, con una función que autoriza varias ventas de una vez de forma atómica.

## Fase 2 (6 agentes en paralelo, después de la Fase 1)
3. **INICIO ADMIN:** indicadores generales con gráficos arriba (aves vivas, mortalidad, ICA, ingresos, gastos y balance, por lote) y debajo las tarjetas de lotes.
4. **FICHA DEL LOTE**, según la especificación de diseño:
   - cabecera con estado, "Editar lote" y "Registrar diario";
   - 4 tarjetas: aves vivas, bajas, etapa con barra y ubicación con fechas;
   - 2 gráficas: peso real contra la curva Cobb y consumo de los últimos 7 días.
   - Todo con datos reales.
5. **VENTAS:**
   - la lista inferior rediseñada: tabla en computadora y tarjetas en celular, que al tocarlas abren el detalle;
   - **autorizar de una en una o varias juntas**: casillas para marcar, con el **total a cobrar** sumado;
   - borrar como admin.
6. **REGISTROS**, como en la app actual:
   - una lista por tipo (diario, bajas, pesos, preventa, ventas, cobros, compras, entregas, gastos y sanidad);
   - **al abrir un registro se ve el detalle completo del formulario**;
   - el admin puede borrar.
7. **DIARIO + BODEGA:**
   - el registro diario muestra el alimento disponible en bodega y lo descuenta;
   - la compra se registra con el precio (total o por bulto) y el sistema saca el **promedio ponderado por etapa**.
8. **GASTOS + SANIDAD:**
   - gastos con el campo **N.º de factura**;
   - sin las categorías Alimento y Sanidad: el alimento se registra en Bodega y la sanidad en Control › Tratamientos, con su monto, y los dos cuentan en los totales.

## Cierre
Auditor de Codex → Claude aplica la 0008 en Supabase y verifica la RLS → revisión en el navegador en computadora y en celular → push → prueba del dueño.
