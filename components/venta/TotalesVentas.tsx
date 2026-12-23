import type { totalesVentas } from "@/lib/ventas-lista";

const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function TotalesVentas({ totales: t, admin }: { totales: ReturnType<typeof totalesVentas>; admin: boolean }) {
  const cifras: [string, string][] = [["Ventas", t.ventas.toLocaleString("en-US")], ["Aves", t.aves.toLocaleString("en-US")], ...(admin ? [["Libras", t.libras.toLocaleString("en-US", { minimumFractionDigits: 2 })], ["Total", usd(t.total)], ["Te deben", usd(t.saldo)]] as [string, string][] : [])];
  return <div><dl className="tarjeta m-0 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-5">{cifras.map(([n, v]) => <div key={n} className="min-w-0"><dt className="text-sm text-gray-600">{n}</dt><dd className="m-0 text-lg font-bold tabular-nums [overflow-wrap:anywhere]">{v}</dd></div>)}</dl>
    {t.anuladas > 0 && <p className="mb-0 mt-2 text-sm text-gray-600">{t.anuladas === 1 ? "Hay 1 venta anulada; se muestra, pero no suma." : `Hay ${t.anuladas} ventas anuladas; se muestran, pero no suman.`}</p>}</div>;
}
