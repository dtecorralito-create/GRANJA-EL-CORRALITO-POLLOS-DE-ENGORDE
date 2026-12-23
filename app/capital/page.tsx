import { Acordeon } from "@/components/ui/Acordeon";
import { randomUUID } from "node:crypto";
import { exigirUsuario } from "@/lib/auth";
import { guardarCapital } from "./actions";
import { calcularResumenNegocio } from "@/lib/finanzas-calculos";
import type { CapitalMovimiento } from "@/lib/db/tipos-finanzas";

const usd = (n: number) => new Intl.NumberFormat("es-SV", { style: "currency", currency: "USD" }).format(n);
const tipos = ["Aporte de capital", "Retiro Dueño", "Devolución Dueño", "Préstamo recibido", "Pago de préstamo", "Ingreso extra"];

export default async function Capital({ searchParams }: { searchParams: Promise<{ error?: string; repetido?: string; guardado?: string }> }) {
  const { supabase } = await exigirUsuario("admin");
  const [movQ, cierresQ] = await Promise.all([
    supabase.from("capital_movimientos").select("*").order("fecha", { ascending: false }),
    supabase.from("cierres_lote").select("resumen"),
  ]);
  const movimientos = (movQ.data ?? []) as CapitalMovimiento[];
  const utilidades = (cierresQ.data ?? []).reduce((s, c) => s + Number((c.resumen as Record<string, unknown>).utilidad ?? 0), 0);
  const capital = movimientos.filter((m) => m.tipo === "Aporte de capital").reduce((s, m) => s + m.monto, 0);
  const retiros = movimientos.filter((m) => m.tipo === "Retiro Dueño").reduce((s, m) => s + m.monto, 0);
  const balance = calcularResumenNegocio(capital, utilidades, retiros);
  const q = await searchParams;
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/El_Salvador" }).format(new Date());
  return <main className="panel space-y-5"><header className="encabezado-pagina"><div><span className="estado-etiqueta">Administración</span><h1>Capital</h1><p>Registra movimientos y consulta el resumen del negocio.</p></div></header>
    {q.error && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-red-800">{q.error === "datos" ? "Revisa el tipo, fecha, concepto y monto." : "No se pudo guardar el movimiento."}</p>}
    {q.repetido && <p role="status" className="rounded-lg bg-amber-50 p-3 text-amber-900">Ya estaba registrado.</p>}
    {q.guardado && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-emerald-900">Movimiento guardado.</p>}
    <section className="tarjeta"><h2>Resumen del negocio</h2><p>Capital aportado + utilidad de lotes cerrados − retiros del dueño.</p><strong className="block text-3xl tabular-nums">{usd(balance)}</strong><div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3"><div>Capital aportado <b className="block tabular-nums">{usd(capital)}</b></div><div>Utilidad de lotes cerrados <b className="block tabular-nums">{usd(utilidades)}</b></div><div>Retiros del dueño <b className="block tabular-nums">{usd(retiros)}</b></div></div></section>
    <Acordeon titulo="Registrar movimiento" detalle="Aporte, retiro o préstamo"><form action={guardarCapital} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2"><input type="hidden" name="id_operacion" value={randomUUID()} /><label className="campo"><span>Fecha</span><input type="date" name="fecha" defaultValue={hoy} required /></label><label className="campo"><span>Tipo de movimiento</span><select name="tipo" required>{tipos.map((t) => <option key={t}>{t}</option>)}</select></label><label className="campo"><span>Concepto</span><input name="concepto" maxLength={160} required /></label><label className="campo"><span>Monto (USD)</span><input name="monto" type="number" inputMode="decimal" min="0.01" step="0.01" className="text-base" required /></label><label className="campo md:col-span-2"><span>Observación (opcional)</span><input name="obs" maxLength={500} /></label><button className="boton md:col-span-2 min-h-12" type="submit">Guardar movimiento</button></form></Acordeon>
    <section className="tarjeta"><h2>Movimientos de capital</h2><div className="mt-3 overflow-x-auto"><table className="tabla-movil w-full min-w-[600px] text-left"><thead><tr><th>Fecha</th><th>Tipo</th><th>Concepto</th><th>Monto</th></tr></thead><tbody>{movimientos.map((m) => <tr key={m.id} className="border-t"><td className="p-3 tabular-nums" data-l="Fecha">{new Date(`${m.fecha}T12:00:00`).toLocaleDateString("es-SV")}</td><td className="p-3" data-l="Tipo">{m.tipo}</td><td className="p-3" data-l="Concepto">{m.concepto}{m.obs && <small className="block text-slate-500">{m.obs}</small>}</td><td className="p-3 font-semibold tabular-nums" data-l="Monto">{usd(m.monto)}</td></tr>)}{!movimientos.length && <tr><td colSpan={4} className="p-5 text-center text-slate-500">Aún no hay movimientos registrados.</td></tr>}</tbody></table></div></section>
  </main>;
}
