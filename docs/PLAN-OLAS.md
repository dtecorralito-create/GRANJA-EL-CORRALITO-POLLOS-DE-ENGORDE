# Plan por olas — igualar la app nueva a la app actual

Fuente: `docs/BRECHAS.md`: 8 brechas P1, 8 P2 y 3 P3. Regla: la app actual (`granja-pollos-web`) manda en vistas, campos y fórmulas. Diseño según `AGENTS.md` (GSAP, Lenis y React Bits con medida).

## Navegación (igual a la app actual)
- **Barra general:** Inicio · Diario · Ventas · Registros · Más.
- **Dentro del lote:**
  - Ventas · Gastos · Ingresos · Control · Gestión.
  - El operario no ve Gastos ni Ingresos.
  - Control tiene pestañas: Pesos · Alimentación · Mortalidad · Tratamientos · Conversión · Cómo va.

## Ola A — P1, uso diario (7 agentes en paralelo + 1 de base de datos primero)
0. **Base de datos (migración 0006):**
   - `pesaje_individual` (preventa, con atípicos);
   - columnas de merma y rendimiento en `ventas`;
   - compras de alimento por bultos o lb con costo total (bodega y saldo).
   - Se aplica con `aplicar.js` y se verifica RLS.
1. **Navegación:** la barra general y la barra del lote, como en la app actual.
2. **Bajas:** pantalla propia, con número escrito, motivos e historial.
3. **Peso semanal:** pantalla propia (Control › Pesos).
4. **Pesaje preventa:** ave por ave en lb o g, con atípicos y promedio válido.
5. **Venta:**
   - aves escritas a mano;
   - cliente opcional;
   - teléfono opcional y escondido;
   - peso frente al cliente;
   - **subtotal en vivo**;
   - **merma y rendimiento** con el pesaje preventa.
6. **Alimento:** compra por bultos o lb con **costo total**; el costo por libra se calcula solo.
7. **Registro diario:** pantalla corta y propia, sin amontonar.

## Ola B — P2
Tratamientos y retiro sanitario · gastos (cantidad × precio, categoría) · ingresos extra · control semanal completo · mortalidad completa · conversión y "Cómo va" · cierre y reapertura con resumen económico.

## Ola C — P3
Reportes · calculadora · guías · avisos · registros editables · Capital · Kárdex · parámetros.

## Cómo se comprueba cada ola
1. Pruebas, tsc, lint y build en verde.
2. Claude revisa el diff contra `BRECHAS.md` y la app actual.
3. Revisión visual a 390 px en el navegador integrado.
4. Auditor Codex.
5. SQL aplicado y verificado.
6. Push y prueba del dueño en el celular.
