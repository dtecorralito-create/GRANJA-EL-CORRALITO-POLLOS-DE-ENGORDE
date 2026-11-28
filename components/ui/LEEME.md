# Sistema de interfaz V2

Usa los componentes propios de formularios desde `@/components/ui` y conserva sus props y nombres de campo. La apariencia vigente está definida en `docs/DISENO-V2.md`: paleta esmeralda, fondos opacos, tarjetas blancas redondeadas y navegación clara.

Los componentes shadcn viven en `components/ui/shadcn/`. Usa `Card`, `Table`, `Sheet`, `Dialog`, `Input`, `Label`, `Select`, `Textarea`, `Badge` y `Progress` según corresponda. Conserva inputs numéricos de al menos 16 px y `tabular-nums` para cifras.

`components/layout/AppShell.tsx` dibuja la navegación principal: lateral fija desde 1024 px y barra inferior blanca en celular. Las secciones del lote se presentan en cápsulas desplazables en móvil. Las acciones principales miden al menos 48 px, tienen etiquetas visibles y errores con `role="alert"`.
