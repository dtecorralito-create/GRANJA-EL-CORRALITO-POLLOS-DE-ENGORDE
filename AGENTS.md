# AGENTS.md — Reglas para Codex en GRANJA EL CORRALITO

Lee esto antes de cada tarea. Responde y escribe todo (UI, mensajes, commits) en español.

## Fuente de verdad (en este orden)
1. La app que el dueño YA usa: `../granja-pollos-web/` (Streamlit). Sus pantallas (`paginas/*.py`), campos y cálculos (`logica/*.py`) mandan. Si la app nueva difiere, se corrige la nueva.
2. `docs/referencia/00–16` y `docs/referencia/PLAN-MVP.md`.
3. `docs/CONTRATOS.md` (tablas, funciones RPC, `id_operacion`).

## Usuario final
Granjero que usa el CELULAR en el galpón, con una mano, a veces con sol. Escribe números enteros a mano. Quiere ver de inmediato cuánto cobra, cuánto pesa, cuánto murió.

## Reglas de diseño visual (obligatorias)
- Mobile-first (360–430 px). Nada se desborda; sin scroll horizontal. Escritorio: máx. 1100 px centrado.
- UNA tarea por pantalla. No amontonar formularios en una página larga: cada acción (Bajas, Peso semanal, Pesaje preventa, Alimento, Venta, Cobro, Gasto…) tiene su pantalla o su hoja/pestaña propia, accesible en 1 toque desde el lote.
- Campos numéricos: `<input inputMode="numeric|decimal">` editable directamente, que se pueda borrar y escribir. NO usar contadores +/- como única entrada.
- Mostrar totales calculados en vivo (subtotal, total a cobrar, saldo, merma) mientras se escribe.
- Botón principal grande (≥ 48 px de alto), al final del formulario o fijo abajo. Etiquetas visibles, unidades al lado (lb, g, $, aves).
- Usar los componentes de `components/ui/` (lee `components/ui/LEEME.md`). Si falta uno, créalo ahí, no estilos sueltos.
- Colores sobrios, alto contraste, tipografía legible (≥ 16 px en inputs para que iOS no haga zoom). Errores con `role="alert"`.

## Animaciones y librerías (instaladas)
- **GSAP** (`gsap`): solo micro-animaciones cortas (≤ 300 ms): entrada de tarjetas, números que suben (KPIs), confirmación al guardar. Respeta `prefers-reduced-motion`. Úsalo en componentes `"use client"` con `useLayoutEffect`/`useGSAP` y limpia en el desmontaje.
- **Lenis** (`lenis`): desplazamiento suave SOLO en pantallas de lectura en escritorio (resumen, reportes). NUNCA en formularios ni en móvil táctil.
- **React Bits** (reactbits.dev): componentes animados copiables. Añádelos uno por uno, solo si aportan, con
  `npx shadcn@latest add https://reactbits.dev/r/<Componente>-TS-TW` (variante TypeScript + Tailwind) y guárdalos en `components/ui/bits/`. Ejemplos útiles: CountUp (KPIs), AnimatedContent / FadeContent (tarjetas). No uses fondos 3D ni efectos pesados: la app debe abrir rápido en un celular barato.
- No instales otras dependencias sin que el brief lo pida. NUNCA ejecutes `npm ci`.

## Reglas técnicas
- Next.js 15 App Router + Server Actions; toda acción empieza con `exigirUsuario`. Cliente Supabase del usuario (nunca el admin) para operar.
- Operaciones críticas por funciones RPC con `id_operacion` (un único campo oculto por formulario, reutilizado en reintentos). Repetido → aviso "Ya estaba registrado".
- El operario nunca recibe dinero (precios, costos, montos) en props ni HTML.
- Cambios de base: migración NUEVA `supabase/migrations/00NN_*.sql` (las 0001–0005 ya están en producción: no las edites).
- Antes de entregar, deja en verde: `npm.cmd test`, `npx.cmd tsc --noEmit`, `npm.cmd run lint`, `npm.cmd run build`.
