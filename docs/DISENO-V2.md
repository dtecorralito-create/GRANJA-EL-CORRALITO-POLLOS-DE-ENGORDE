# Diseño V2 — Verde esmeralda (pedido del dueño, 27/11/2026)

Reemplaza el estilo cristal con menú lateral oscuro de `docs/DISENO.md`. Esas reglas siguen valiendo en lo funcional: datos reales, operario sin dinero y `tabular-nums`. Las referencias son capturas de diseños de terceros: se toma **el estilo, no se copian** marcas, textos ni ilustraciones.

## Paleta
| Uso | Color |
|---|---|
| Primario (botones, elemento activo, gráficos) | Esmeralda `#059669`; al pasar el cursor `#047857`; texto sobre él, blanco |
| Fondo suave verde (elemento activo, badges, secciones en el celular) | `#ecfdf5` / `#d1fae5` |
| Fondo de la app | `#f3f4f6` |
| Tarjetas | Blanco `#ffffff` con borde `#e5e7eb` |
| Texto | Títulos `#111827`, cuerpo `#374151`, secundario `#4b5563` (nunca más claro) |
| Variación | Positiva: verde `#059669` sobre `#ecfdf5`. Negativa: rojo `#dc2626` sobre `#fef2f2` |

Botón oscuro secundario: `#111827`.

## Computadora (estilo panel de administración moderno)
- La app va dentro de un contenedor blanco con esquinas muy redondeadas (`rounded-3xl`), sobre un fondo gris claro.
- **Menú lateral CLARO**, blanco, de 240 px:
  - logo (cuadro verde con un pollito o una hoja, y "El Corralito");
  - etiquetas de sección en mayúsculas pequeñas grises: MENÚ PRINCIPAL, LOTE, GENERAL;
  - cada elemento con icono de Lucide;
  - el elemento **activo**: fondo verde suave y texto e icono esmeralda;
  - contadores pequeños grises (por ejemplo, el n.º de avisos);
  - abajo: Más, Cerrar sesión y una tarjeta verde (por ejemplo, "Lote activo: día X").
- **Barra superior:**
  - buscador redondeado (lotes, ventas, clientes);
  - iconos redondos de Ayuda (Guías) y **Avisos con su contador**;
  - avatar con iniciales, nombre y rol.
- **Cabecera de página:**
  - "Buenos días, Alexis" en grande y una frase gris debajo;
  - a la derecha, una cápsula con la fecha de hoy y un botón principal (por ejemplo, "+ Nuevo lote" o "Exportar").
- **Tarjetas:**
  - blancas, `rounded-2xl`, borde gris muy suave, sin sombra fuerte;
  - arriba, un icono en un cuadro redondeado gris o verde, el título y un botón "⋯";
  - **cifra grande**;
  - debajo, un badge de variación (por ejemplo, "+3.2 % ↑ vs semana pasada") en verde o rojo.
- **Gráficos:** barras esmeralda con degradado hacia transparente, la barra destacada sólida con un tooltip tipo tarjeta, ejes grises y sin líneas verticales.
- **Tablas:** cabecera gris suave, filas amplias, estado en cápsulas ("Pagado" en verde, "Debe" en ámbar o rojo) y acción "⋯".

## Celular (estilo app móvil limpia)
- Fondo gris muy claro, o **verde suave** (`#ecfdf5`) en las pantallas de un lote o sección.
- Barra superior simple: atrás o menú, el título centrado y una acción a la derecha.
- Listas:
  - cada fila es una tarjeta redondeada, con un **cuadro de icono verde** a la izquierda;
  - título, dato y una barra de progreso verde cuando aplique.
- **Botones en cápsula a todo el ancho**: el principal esmeralda sólido, el secundario contorneado.
- Atajos como **círculos de icono** en una fila (Diario, Bajas, Pesar, Vender, Gasto).
- Barra inferior blanca, con el icono activo esmeralda y un indicador en cápsula.
- **Login:**
  - fondo esmeralda;
  - el título blanco sobre la ilustración (que hoy no se lee);
  - el sol no debe tapar el subtítulo;
  - los campos con un solo borde, sin la caja interna doble.
