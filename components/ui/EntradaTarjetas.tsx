import type { ReactNode } from "react";

// GSAP retirado a pedido del dueño: envoltorio simple, sin animación.
export function EntradaTarjetas({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
