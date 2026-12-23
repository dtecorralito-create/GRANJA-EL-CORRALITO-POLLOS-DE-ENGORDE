"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { salir } from "@/app/cuenta-inactiva/actions";
import { Home, ClipboardList, ShoppingCart, BookOpen, Ellipsis, Bird, Wallet, Warehouse, ChartNoAxesCombined, Bell, CircleHelp, Search, LogOut, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";
import { Calculator, Palette, Send, ShieldCheck } from "lucide-react";
import { RegistroActividad } from "./RegistroActividad";
import { SincronizarTema } from "./SincronizarTema";

const general = [
  { label: "Inicio", href: "/", Icon: Home },
  { label: "Diario", href: "/diario", Icon: ClipboardList },
  { label: "Ventas", href: "/ventas", Icon: ShoppingCart },
  { label: "Registros", href: "/registros", Icon: BookOpen },
  { label: "Más", href: "/mas", Icon: Ellipsis },
];

type LoteActivo = { id: string; dia: number; diasObjetivo: number } | null;

export default function AppShell({ children, admin, esSuper = false, nombre, rol, loteActivo }: { children: ReactNode; admin: boolean; esSuper?: boolean; nombre: string; rol: string; loteActivo: LoteActivo }) {
  const pathname = usePathname();
  const lote = pathname.match(/^\/lotes\/([^/]+)/);
  const id = lote ? decodeURIComponent(lote[1]) : "";
  const base = `/lotes/${encodeURIComponent(id)}`;
  const seccionesLote = id ? [
    { label: "Ventas", href: `${base}/ventas`, Icon: ShoppingCart },
    ...(admin ? [{ label: "Gastos", href: `${base}/gastos`, Icon: Wallet }, { label: "Ingresos", href: `${base}/ingresos`, Icon: TrendingUp }] : []),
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
  const iniciales = nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((parte) => parte[0]).join("").toLocaleUpperCase("es");
  // Pantallas de acceso: nunca dentro del menú, aunque haya sesión.
  if (["/login", "/cambiar-clave", "/cuenta-inactiva", "/salir"].includes(pathname)) return <>{children}</>;

  return <div className="app-shell">
    <RegistroActividad />
    <SincronizarTema />
    <aside className="app-sidebar">
      <Link className="app-brand" href="/"><Bird size={22} /><span>El Corralito</span></Link>
      <p className="sidebar-seccion">Menú principal</p>
      <nav aria-label="Navegación principal">{navegacionGeneral.map((item) => <div key={item.label}>{enlace(item)}{item.label === "Diario" && admin && <Link href="/gastos" className={`app-nav-link${pathname === "/gastos" ? " activa" : ""}`}><Wallet size={19}/><span>Gastos compartidos</span></Link>}{item.label === "Diario" && admin && <Link href="/simulador" className={`app-nav-link${pathname === "/simulador" ? " activa" : ""}`}><Calculator size={19}/><span>Simulador de precio</span></Link>}{item.label === "Diario" && esSuper && <Link href="/calculadora/inversion" className={`app-nav-link${pathname === "/calculadora/inversion" ? " activa" : ""}`}><TrendingUp size={19}/><span>Calculadora de inversión</span></Link>}</div>)}</nav>
      {seccionesLote.length > 0 && <section className="sidebar-lote"><p>Lote</p><nav aria-label="Secciones del lote">
        {seccionesLote.map((item) => <div key={item.label}>{enlace(item)}{item.label === "Control" && <div className="sidebar-control-links">
          <Link href={`${base}/control/diario`} className="app-nav-link">Diario</Link>
          <Link href={`${base}/control/mortalidad`} className="app-nav-link">Bajas</Link>
          <Link href={`${base}/control/pesos`} className="app-nav-link">Peso semanal</Link>
          <Link href={`${base}/control/preventa`} className="app-nav-link">Pesaje preventa</Link>
        </div>}</div>)}
      </nav></section>}
      <p className="sidebar-seccion sidebar-general">General</p>
      <nav aria-label="Enlaces generales"><Link href="/avisos" className={`app-nav-link${pathname.startsWith("/avisos") ? " activa" : ""}`}><Bell size={19}/><span>Avisos</span></Link><Link href="/guias" className="app-nav-link"><CircleHelp size={19}/><span>Ayuda</span></Link><Link href="/apariencia" className={`app-nav-link${pathname === "/apariencia" ? " activa" : ""}`}><Palette size={19}/><span>Apariencia</span></Link>{esSuper && <Link href="/auditoria" className={`app-nav-link${pathname.startsWith("/auditoria") ? " activa" : ""}`}><ShieldCheck size={19}/><span>Auditoría</span></Link>}{esSuper && <Link href="/notificaciones" className={`app-nav-link${pathname.startsWith("/notificaciones") ? " activa" : ""}`}><Send size={19}/><span>Enviar aviso</span></Link>}</nav>
      {/* Formulario y no Link: un Link a /salir se precarga solo y cerraba la sesión sin tocarlo. */}
      <form action={salir}><button type="submit" className="app-nav-link sidebar-logout w-full border-0 bg-transparent text-left"><LogOut size={19}/><span>Cerrar sesión</span></button></form>
      <div className="sidebar-bottom-card"><Link href={loteActivo ? `/lotes/${encodeURIComponent(loteActivo.id)}` : "/lotes/nuevo"}>{loteActivo ? <><p>Lote activo</p><strong>{loteActivo.id}</strong><p>Día {loteActivo.dia} de {loteActivo.diasObjetivo}</p></> : <><strong>Crea tu primer lote</strong><p>Empieza el registro de tu granja</p></>}</Link></div>
    </aside>
    <div className="app-main">
      <header className="mobile-topbar"><Link className="app-brand" href="/"><Bird size={22}/><strong>El Corralito</strong></Link><Link className="topbar-avisos" href="/avisos" aria-label="Avisos"><Bell size={22}/></Link></header>
      <header className="desktop-topbar">
        <form className="desktop-search" action="/registros" method="get"><Search size={18} aria-hidden="true"/><input name="q" type="search" placeholder="Buscar lotes, ventas, clientes…" aria-label="Buscar lotes, ventas o clientes"/></form>
        <Link href="/guias" className="topbar-circle" aria-label="Ayuda"><CircleHelp size={19}/></Link>
        <Link href="/avisos" className="topbar-circle topbar-avisos" aria-label="Avisos"><Bell size={19}/></Link>
        <div className="topbar-user"><div className="topbar-avatar">{iniciales || "EC"}</div><span><strong>{nombre}</strong><small>{esSuper ? "superadministrador" : rol}</small></span></div>
      </header>
      <main className="app-contenedor">{children}</main>
    </div>
    <nav className="app-bottom-nav" aria-label="Navegación principal">{navegacionGeneral.map((item) => enlace(item, true))}</nav>
  </div>;
}
