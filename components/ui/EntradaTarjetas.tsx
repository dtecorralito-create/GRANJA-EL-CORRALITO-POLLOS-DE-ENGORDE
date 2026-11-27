"use client";
import { useLayoutEffect, type ReactNode } from "react";
import { gsap } from "gsap";
export function EntradaTarjetas({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const ctx = gsap.context(() => { gsap.from(".tarjeta-lote", { y: 10, opacity: 0, duration: 0.22, stagger: 0.04, ease: "power1.out" }); });
    return () => ctx.revert();
  }, []);
  return <>{children}</>;
}
