# Contrato de exportación PDF tabular

Los PDF de reportes por lote, comparación de Informes y exportación de Registros se generan en el navegador con `jspdf` y `jspdf-autotable`, usando `lib/pdf-tablas.ts`.

- Cada página incluye el nombre de la granja, título, lote(s), galpón y fechas disponibles, filtros y fecha de generación en zona `America/Guayaquil`.
- Las tablas tienen bordes, encabezado oscuro con texto blanco, filas alternas y alineación numérica a la derecha. La paginación aparece como “Página X de Y”.
- Importes se presentan como `$0.00`, libras como `0.00 lb`, gramos como `0000 g` y porcentajes como `0.00 %`.
- Registros agrupa por categoría, agrega subtotal por grupo y un total general.
- La exportación recibe solo las columnas disponibles para el rol. En particular, el operario no obtiene campos de ventas, costos ni otros montos monetarios.
