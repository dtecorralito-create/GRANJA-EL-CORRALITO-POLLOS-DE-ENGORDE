"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ClipboardList, ShoppingCart, BookOpen, Ellipsis, Bird, Wallet, Warehouse, ChartNoAxesCombined } from "lucide-react";
import type { ReactNode } from "react";

const general = [
  { label: "Inicio", href: "/", Icon: Home },
  { label: "Diario", href: "/diario", Icon: ClipboardList },
  { label: "Ventas", href: "/ventas", Icon: ShoppingCart },
  { label: "Registros", href: "/registros", Icon: BookOpen },
  { label: "Más", href: "/mas", Icon: Ellipsis },
];

export default function AppShell({ children, admin }: { children: ReactNode; admin: boolean }) {
  const pathname = usePathname();
  const lote = pathname.match(/^\/lotes\/([^/]+)/);
  const id = lote ? decodeURIComponent(lote[1]) : "";
  const base = `/lotes/${encodeURIComponent(id)}`;
  const seccionesLote = id ? [
    { label: "Ventas", href: `${base}/ventas`, Icon: ShoppingCart },
    ...(admin ? [{ label: "Gastos", href: `${base}/gastos`, Icon: Wallet }, { label: "Ingresos", href: `${base}/ingresos`, Icon: Wallet }] : []),
    { label: "Control", href: `${base}/control/pesos`, Icon: ChartNoAxesCombined },
    { label: "Gestión", href: `${base}/gestion`, Icon: Warehouse },
  ] : [];
  const navegacionGeneral = id ? general.filter((item) => item.label !== "Ventas") : general;
  const enlace = (item: typeof general[number], movil = false) => {
    const activo = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
    return <Link key={item.label} href={item.href} className={`app-nav-link${activo ? " activa" : ""}${movil ? " mobile" : ""}`} aria-current={activo ? "page" : undefined}>
      <item.Icon size={19} strokeWidth={1.8} /><span>{item.label}</span>
    </Link>;
  };

  return <div className="app-shell">
    <aside className="app-sidebar">
      <Link className="app-brand" href="/"><Bird size={22} /><span>El Corralito</span></Link>
      <nav aria-label="Navegación principal">{navegacionGeneral.map((item) => enlace(item))}</nav>
      {seccionesLote.length > 0 && <section className="sidebar-lote"><nav aria-label="Secciones del lote">
        {seccionesLote.map((item) => <div key={item.label}>{enlace(item)}{item.label === "Control" && <div className="sidebar-control-links">
          <Link href={`${base}/control/pesos`} className="app-nav-link">Peso semanal</Link>
          <Link href={`${base}/control/preventa`} className="app-nav-link">Pesaje preventa</Link>
        </div>}</div>)}
      </nav></section>}
    </aside>
    <div className="app-main">{children}</div>
    <nav className="app-bottom-nav" aria-label="Navegación principal">{navegacionGeneral.map((item) => enlace(item, true))}</nav>
  </div>;
}
