# Sistema de interfaz

Importa los componentes propios de formularios desde `@/components/ui`. Conserva sus props y nombres de campo: las pantallas dependen de ellos.

## Shadcn

Los componentes shadcn viven en `components/ui/shadcn/`, configurados en `components.json` con Tailwind 4, estilo new-york y paleta slate. Usa `Card` para contenido agrupado, `Table` para listas densas de escritorio, `Sheet` para detalle o edici?n lateral, `Dialog` para confirmar acciones, `Checkbox` para selecci?n m?ltiple y `Tabs` para vistas hermanas. `Input`, `Label`, `Select` y `Textarea` son controles est?ndar. Conserva inputs num?ricos de al menos 16 px. `Skeleton` comunica carga; `Badge` y `Progress` muestran estado o avance.

## Apariencia y navegaci?n

Las tarjetas usan `.tarjeta` (cristal blanco transl?cido, borde y sombra sutil). Fondo y foco est?n en `app/globals.css`; en m?vil el blur se reduce. Usa `tabular-nums` para cifras y `lucide-react` para iconos, sin emojis como iconograf?a funcional.

`components/layout/AppShell.tsx` dibuja la navegaci?n principal: lateral fija desde 1024 px y barra inferior en m?vil. No agregues navegaci?n global dentro de p?ginas. El layout del lote muestra cabecera y pesta?as compactas en m?vil; las secciones del lote van en el men? lateral en escritorio.

Las acciones principales deben medir al menos 48 px, tener etiquetas visibles y errores con `role="alert"`. Cada pantalla resuelve una tarea principal.
