"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode, ButtonHTMLAttributes } from "react";

type BotonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variante?: "primario" | "secundario" | "peligro" };
export function Boton({ variante = "primario", className = "", ...props }: BotonProps) {
  return <button className={`boton boton-${variante} ${className}`} {...props} />;
}
export function Campo({ etiqueta, ayuda, error, children }: { etiqueta: string; ayuda?: string; error?: string; children: ReactNode }) {
  return <label className="campo"><span>{etiqueta}</span>{children}{ayuda && <small>{ayuda}</small>}{error && <small className="texto-error">{error}</small>}</label>;
}
export function CampoNumero({ etiqueta, unidad, ...props }: { etiqueta: string; unidad: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className="campo"><span>{etiqueta}</span><span className="campo-unidad"><input inputMode="decimal" {...props} /><span>{unidad}</span></span></label>;
}
export function Chips({ etiqueta, opciones, name, valor }: { etiqueta: string; opciones: readonly string[]; name: string; valor?: string }) {
  return <fieldset className="grupo-chips"><legend>{etiqueta}</legend><div className="chips">{opciones.map((opcion, i) => <label className="chip-opcion" key={opcion}><input type="radio" name={name} value={opcion} defaultChecked={valor ? valor === opcion : i === 0} required /><span>{opcion}</span></label>)}</div></fieldset>;
}
export function Contador({ etiqueta, name, inicial = 0, max, resultado }: { etiqueta: string; name: string; inicial?: number; max?: number; resultado?: (cantidad: number) => string }) {
  return <label className="campo">{etiqueta}<span className="contador"><button type="button" aria-label={`Disminuir ${etiqueta}`} onClick={(e) => { const input = e.currentTarget.parentElement?.querySelector('input'); if (input) { input.stepDown(); input.dispatchEvent(new Event("input", { bubbles: true })); } }}>−</button><input type="number" name={name} defaultValue={inicial} min="0" max={max} inputMode="numeric" onInput={(e) => { const output = e.currentTarget.parentElement?.parentElement?.querySelector("output"); if (output && resultado) output.textContent = resultado(Number(e.currentTarget.value)); }} /><button type="button" aria-label={`Aumentar ${etiqueta}`} onClick={(e) => { const input = e.currentTarget.parentElement?.querySelector('input'); if (input) { input.stepUp(); input.dispatchEvent(new Event("input", { bubbles: true })); } }}>+</button></span>{resultado && <output>{resultado(inicial)}</output>}</label>;
}
export function Tarjeta({ children, className = "" }: { children: ReactNode; className?: string }) { return <section className={`tarjeta ${className}`}>{children}</section>; }
export function CabeceraFormulario({ titulo, detalle, tema = "lotes" }: { titulo: string; detalle?: string; tema?: "lotes" | "mortalidad" | "ventas" | "alimento" }) { return <header className={`cabecera-formulario tema-${tema}`}><span>Granja El Corralito</span><h1>{titulo}</h1>{detalle && <p>{detalle}</p>}</header>; }
export function Pestanas({ activa, opciones, baseHref = "", enlaces }: { activa: string; opciones?: readonly string[]; baseHref?: string; enlaces?: readonly { nombre: string; href: string }[] }) { const items = enlaces ?? (opciones ?? ["Activos", "Cerrados"]).map((nombre) => ({ nombre, href: baseHref ? `${baseHref}?filtro=${encodeURIComponent(nombre)}` : nombre === "Activos" ? "/" : "/?ver=cerrados" })); return <nav className="pestanas" aria-label="Navegación del lote">{items.map(({ nombre, href }) => <Link key={nombre} aria-current={activa === nombre ? "page" : undefined} className={activa === nombre ? "activa" : ""} href={href}>{nombre}</Link>)}</nav>; }
export function PestanasControl({ id, activa }: { id: string; activa?: string }) {
  const pathname = usePathname();
  const pestanaActiva = activa ?? (pathname.endsWith("/preventa") ? "Preventa" : pathname.endsWith("/alimentacion") ? "Alimentaci\u00f3n" : pathname.endsWith("/mortalidad") ? "Mortalidad" : pathname.endsWith("/tratamientos") ? "Tratamientos" : pathname.endsWith("/conversion") ? "Conversi\u00f3n" : pathname.endsWith("/como-va") ? "C\u00f3mo va" : "Pesos");
  const base = `/lotes/${encodeURIComponent(id)}/control`;
  const items = [{ nombre: "Pesos", href: `${base}/pesos` }, { nombre: "Preventa", href: `${base}/preventa` }, { nombre: "Alimentaci\u00f3n", href: `${base}/alimentacion` }, { nombre: "Mortalidad", href: `${base}/mortalidad` }, { nombre: "Tratamientos", href: `${base}/tratamientos` }, { nombre: "Conversi\u00f3n", href: `${base}/conversion` }, { nombre: "C\u00f3mo va", href: `${base}/como-va` }];
  return <nav className="pestanas-control" aria-label="Pestanas de control">{items.map((item) => <Link key={item.nombre} href={item.href} aria-current={pestanaActiva === item.nombre ? "page" : undefined} className={pestanaActiva === item.nombre ? "activa" : ""}>{item.nombre}</Link>)}</nav>;
}
export function Semaforo({ estado = "Bien" }: { estado?: "Bien" | "Atención" | "Mal" }) { return <span className={`semaforo semaforo-${estado.toLowerCase()}`}><b aria-hidden="true">{estado === "Bien" ? "✓" : estado === "Mal" ? "!" : "◷"}</b> {estado}</span>; }
export function EstadoVacio({ titulo, detalle }: { titulo: string; detalle: string }) { return <div className="estado-vacio"><span aria-hidden="true">🐣</span><h2>{titulo}</h2><p>{detalle}</p></div>; }
export function Aviso({ children, tipo = "error" }: { children: ReactNode; tipo?: "error" | "exito" }) { return <p className={`aviso aviso-${tipo}`} role="alert">{children}</p>; }
export function BarraProgresoEtapas({ tramos, dia, diasObjetivo }: { tramos: { etapa: string; desde: number; hasta: number }[]; dia: number; diasObjetivo: number }) { const colores = ["#5278ad", "#287a5b", "#bd851c", "#a94f39"]; return <div className="progreso-etapas"><div className="progreso-tramos" role="img" aria-label={`Avance: día ${dia} de ${diasObjetivo}`} title={`Día ${dia} de ${diasObjetivo}`}>{tramos.map((t, i) => <span key={t.etapa} style={{ width: `${Math.max(0, (t.hasta - t.desde + 1) / diasObjetivo * 100)}%`, background: colores[i] }} />)}<i style={{ left: `${Math.min(100, dia / diasObjetivo * 100)}%` }} /></div><div className="progreso-leyenda">{tramos.map((t, i) => <span key={t.etapa}><i style={{ background: colores[i] }} />{t.etapa}</span>)}</div></div>; }


