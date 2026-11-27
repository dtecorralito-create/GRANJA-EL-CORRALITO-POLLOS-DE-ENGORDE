"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ClipboardList, ShoppingCart, BookOpen, Ellipsis, Bird, LogOut, Wallet, Warehouse, ChartNoAxesCombined } from "lucide-react";
import type { ReactNode } from "react";
const general = [
 {label:"Inicio",href:"/",Icon:Home},{label:"Diario",href:"/diario",Icon:ClipboardList},{label:"Ventas",href:"/ventas",Icon:ShoppingCart},{label:"Registros",href:"/registros",Icon:BookOpen},{label:"M\u00e1s",href:"/mas",Icon:Ellipsis},
];
export default function AppShell({children,admin}:{children:ReactNode;admin:boolean}) {
 const pathname=usePathname(); const lot=pathname.match(/^\/lotes\/([^/]+)/); const id=lot?decodeURIComponent(lot[1]):""; const base=`/lotes/${encodeURIComponent(id)}`;
 const lote=id?[{label:"Ventas",href:`${base}/ventas`,Icon:ShoppingCart},...(admin?[{label:"Gastos",href:`${base}/gastos`,Icon:Wallet},{label:"Ingresos",href:`${base}/ingresos`,Icon:Wallet}]:[]),{label:"Control",href:`${base}/control/pesos`,Icon:ChartNoAxesCombined},{label:"Gesti\u00f3n",href:`${base}/gestion`,Icon:Warehouse}]:[];
 const link=(item:typeof general[number],mobile=false)=>{const active=item.href==="/"?pathname==="/":pathname.startsWith(item.href);return <Link key={item.label} href={item.href} className={`app-nav-link${active?" activa":""}${mobile?" mobile":""}`} aria-current={active?"page":undefined}><item.Icon size={19} strokeWidth={1.8}/><span>{item.label}</span></Link>};
 return <div className="app-shell"><aside className="app-sidebar"><Link className="app-brand" href="/"><Bird size={22}/><span>El Corralito</span></Link><nav aria-label={"Navegaci\u00f3n principal"}>{general.map(item=>link(item))}</nav>{lote.length>0&&<section className="sidebar-lote"><p>{"Lote \u00b7 "}{id}</p><nav aria-label="Secciones del lote">{lote.map(item=>link(item))}</nav></section>}<Link className="app-nav-link sidebar-logout" href="/salir"><LogOut size={19}/><span>{"Cerrar sesi\u00f3n"}</span></Link></aside><div className="app-main">{children}</div><nav className="app-bottom-nav" aria-label={"Navegaci\u00f3n principal"}>{general.map(item=>link(item,true))}</nav></div>;
}
