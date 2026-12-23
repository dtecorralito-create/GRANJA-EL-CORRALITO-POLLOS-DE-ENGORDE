import Link from "next/link";
import type { ReactNode } from "react";

const usd = (n: number) => `${n < 0 ? "−" : ""}$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Cifras generales de los lotes activos. Sin `dinero` (operario) solo salen aves y mortalidad.
export function IndicadoresInicio({ aves, dinero }: { aves: { vivas: number; bajas: number; iniciales: number; lotes: number }; dinero: null | { ingresos: number; gastos: number; porCobrar: number; cambio: number | null } }) {
  const mortalidad = aves.iniciales > 0 ? (aves.bajas / aves.iniciales) * 100 : 0;
  const cifras: { titulo: string; valor: string; detalle: ReactNode; href: string }[] = [
    { titulo: "Aves vivas", valor: aves.vivas.toLocaleString("en-US"), detalle: `${aves.lotes} ${aves.lotes === 1 ? "lote activo" : "lotes activos"}`, href: "/lotes" },
    { titulo: "Mortalidad", valor: `${mortalidad.toFixed(2)} %`, detalle: `${aves.bajas} ${aves.bajas === 1 ? "baja" : "bajas"}`, href: "/registros" },
    ...(dinero ? [
      { titulo: "Ingresos", valor: usd(dinero.ingresos), detalle: dinero.cambio == null ? "Lotes activos" : <span className={dinero.cambio >= 0 ? "font-semibold text-green-700" : "font-semibold text-red-700"}>{dinero.cambio >= 0 ? "↑" : "↓"} {Math.abs(dinero.cambio).toFixed(1)} % contra la semana anterior</span>, href: "/ventas" },
      { titulo: "Gastos", valor: usd(dinero.gastos), detalle: "Lotes activos", href: "/gastos" },
      { titulo: "Balance", valor: usd(dinero.ingresos - dinero.gastos), detalle: "Ingresos menos gastos", href: "/reportes" },
      { titulo: "Por cobrar", valor: usd(dinero.porCobrar), detalle: "Saldo pendiente", href: "/ventas?filtro=Deben" },
    ] : []),
  ];
  return <section aria-label="Indicadores generales" className="tarjeta overflow-hidden !p-0"><ul className={`m-0 grid list-none grid-cols-2 gap-px bg-gray-200 p-0 ${dinero ? "lg:grid-cols-3 2xl:grid-cols-6" : ""}`}>{cifras.map((c) => <li key={c.titulo} className="min-w-0 bg-card"><Link href={c.href} className="block h-full p-4 text-gray-900 no-underline hover:bg-gray-50"><span className="block text-sm text-gray-600">{c.titulo}</span><strong className="block text-xl tabular-nums [overflow-wrap:anywhere] sm:text-2xl">{c.valor}</strong><span className="block text-sm leading-snug text-gray-600">{c.detalle}</span></Link></li>)}</ul></section>;
}
