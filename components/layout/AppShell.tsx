"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Bell, Bird, BookOpen, Calculator, ChartNoAxesCombined, CircleHelp, Ellipsis, Home, Layers, LogOut, Palette, Plus, Search, Send, ShieldCheck, ShoppingCart, TrendingUp, Wallet, Warehouse, type LucideIcon } from "lucide-react";
import { salir } from "@/app/cuenta-inactiva/actions";
import { gruposMas, principalActivo, type Principal } from "@/lib/nav-general";
import { EVENTO_REGISTRAR } from "./BotonRegistrar";
import { HojaRegistrar, type LoteMenu } from "./HojaRegistrar";
import { RegistroActividad } from "./RegistroActividad";
import { SincronizarTema } from "./SincronizarTema";

const PRINCIPAL: { clave: Principal; label: string; href: string; Icon: LucideIcon }[] = [
  { clave: "inicio", label: "Inicio", href: "/", Icon: Home },
  { clave: "lotes", label: "Lotes", href: "/lotes", Icon: Layers },
  { clave: "ventas", label: "Ventas", href: "/ventas", Icon: ShoppingCart },
  { clave: "mas", label: "Más", href: "/mas", Icon: Ellipsis },
];

const ICONOS_LATERAL: Record<string, LucideIcon> = {
  "/registros": BookOpen, "/gastos": Wallet, "/simulador": Calculator, "/calculadora/inversion": TrendingUp, "/avisos": Bell,
  "/guias": CircleHelp, "/apariencia": Palette, "/auditoria": ShieldCheck, "/notificaciones": Send,
};

export default function AppShell({ children, admin, esSuper = false, nombre, rol, lotesActivos }: { children: ReactNode; admin: boolean; esSuper?: boolean; nombre: string; rol: string; lotesActivos: LoteMenu[] }) {
  const pathname = usePathname();
  const [registrar, setRegistrar] = useState(false);
  const [loteElegido, setLoteElegido] = useState("");
  useEffect(() => {
    const abrir = (e: Event) => { setLoteElegido((e as CustomEvent<string>).detail); setRegistrar(true); };
    window.addEventListener(EVENTO_REGISTRAR, abrir);
    return () => window.removeEventListener(EVENTO_REGISTRAR, abrir);
  }, []);
  const lote = pathname.match(/^\/lotes\/([^/]+)/);
  const id = lote && lote[1] !== "nuevo" ? decodeURIComponent(lote[1]) : "";
  const base = `/lotes/${encodeURIComponent(id)}`;
  const seccionesLote = id ? [
    { label: "Ventas del lote", href: `${base}/ventas`, Icon: ShoppingCart },
    ...(admin ? [{ label: "Gastos", href: `${base}/gastos`, Icon: Wallet }, { label: "Ingresos", href: `${base}/ingresos`, Icon: TrendingUp }] : []),
    { label: "Control", href: `${base}/control/pesos`, Icon: ChartNoAxesCombined },
    { label: "Gestión", href: `${base}/gestion`, Icon: Warehouse },
  ] : [];
  const lateral = gruposMas(admin, esSuper).flatMap((g) => g.items).filter((i) => i.lateral);
  // En el lateral, una pantalla con enlace propio se marca ahí y no en "Más".
  const principal = principalActivo(pathname);
  const conEnlacePropio = lateral.some((i) => i.href === pathname);
  const enlace = (href: string, label: string, Icon: LucideIcon, activo: boolean) =>
    <Link key={href} href={href} className={`app-nav-link${activo ? " activa" : ""}`} aria-current={activo ? "page" : undefined}><Icon size={19} strokeWidth={1.8} aria-hidden="true" /><span>{label}</span></Link>;
  const iniciales = nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((parte) => parte[0]).join("").toLocaleUpperCase("es");
  const primero = lotesActivos[0];
  // Pantallas de acceso: nunca dentro del menú, aunque haya sesión.
  if (["/login", "/cambiar-clave", "/cuenta-inactiva", "/salir"].includes(pathname)) return <>{children}</>;

  const barra = PRINCIPAL.map((i) => enlace(i.href, i.label, i.Icon, principal === i.clave));
  return <div className="app-shell">
    <RegistroActividad />
    <SincronizarTema />
    <aside className="app-sidebar">
      <Link className="app-brand" href="/"><Bird size={22} /><span>El Corralito</span></Link>
      <button type="button" className="boton sidebar-registrar" onClick={() => setRegistrar(true)}><Plus size={20} aria-hidden="true" />Registrar</button>
      <nav aria-label="Navegación principal">{PRINCIPAL.map((i) => enlace(i.href, i.label, i.Icon, principal === i.clave && !(i.clave === "mas" && conEnlacePropio)))}</nav>
      {seccionesLote.length > 0 && <section className="sidebar-lote"><p>Lote</p><nav aria-label="Secciones del lote">
        {seccionesLote.map((item) => <div key={item.label}>{enlace(item.href, item.label, item.Icon, pathname.startsWith(item.href))}{item.label === "Control" && <div className="sidebar-control-links">
          <Link href={`${base}/control/diario`} className="app-nav-link">Diario</Link>
          <Link href={`${base}/control/mortalidad`} className="app-nav-link">Bajas</Link>
          <Link href={`${base}/control/pesos`} className="app-nav-link">Peso semanal</Link>
          <Link href={`${base}/control/preventa`} className="app-nav-link">Pesaje preventa</Link>
        </div>}</div>)}
      </nav></section>}
      <p className="sidebar-seccion sidebar-general">General</p>
      <nav aria-label="Enlaces generales">{lateral.map((i) => enlace(i.href, i.nombre, ICONOS_LATERAL[i.href] ?? Ellipsis, pathname === i.href))}</nav>
      {/* Formulario y no Link: un Link a /salir se precarga solo y cerraba la sesión sin tocarlo. */}
      <form action={salir}><button type="submit" className="app-nav-link sidebar-logout w-full border-0 bg-transparent text-left"><LogOut size={19}/><span>Cerrar sesión</span></button></form>
      <div className="sidebar-bottom-card"><Link href={primero ? `/lotes/${encodeURIComponent(primero.id)}` : "/lotes/nuevo"}>{primero ? <><p>Lote activo</p><strong>{primero.id}</strong><p>Día {primero.dia} de {primero.diasObjetivo}</p></> : <><strong>Crea tu primer lote</strong><p>Empieza el registro de tu granja</p></>}</Link></div>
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
    <nav className="app-bottom-nav" aria-label="Navegación principal">
      {barra.slice(0, 2)}
      <button type="button" className="app-nav-link nav-registrar" aria-haspopup="dialog" onClick={() => setRegistrar(true)}><i><Plus size={26} strokeWidth={2.4} aria-hidden="true" /></i><span>Registrar</span></button>
      {barra.slice(2)}
    </nav>
    <HojaRegistrar abierta={registrar} cerrar={() => { setRegistrar(false); setLoteElegido(""); }} lotes={lotesActivos} loteActual={loteElegido || id} admin={admin} />
  </div>;
}
