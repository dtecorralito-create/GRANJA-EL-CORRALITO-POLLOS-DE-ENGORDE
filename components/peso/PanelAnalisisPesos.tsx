import type { AnalisisPesos } from "@/lib/analisis-pesos";

const f = (n: number, d = 2) => n.toLocaleString("es-SV", { minimumFractionDigits: d, maximumFractionDigits: d });
const COLOR = { buena: "text-emerald-800 bg-emerald-50 border-emerald-200", regular: "text-amber-900 bg-amber-50 border-amber-200", mala: "text-red-900 bg-red-50 border-red-200" } as const;
const CONF = { confiable: "🟢 Confiable", aceptable: "🟡 Aceptable", "poco confiable": "🔴 Poco confiable", insuficiente: "🔴 Muestra insuficiente" } as const;

// Resultado del análisis de una lista de pesos: uniformidad y confiabilidad del promedio para la venta.
export function PanelAnalisisPesos({ a }: { a: AnalisisPesos }) {
  const maxAves = Math.max(1, ...a.rangos.map((x) => x.aves));
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-3"><p className="text-xs text-gray-700">Promedio ({a.n} aves)</p><p className="text-xl font-bold tabular-nums text-gray-900">{f(a.promedio)} lb</p><p className="text-xs text-gray-600">{f(a.promedio * 453.59237, 0)} g</p></div>
        <div className={`rounded-xl border p-3 ${COLOR[a.nivelUniformidad]}`}><p className="text-xs">Uniformidad (±10 %)</p><p className="text-xl font-bold tabular-nums">{f(a.uniformidad, 1)} %</p><p className="text-xs capitalize">{a.nivelUniformidad}</p></div>
        <div className="rounded-xl border border-gray-200 bg-white p-3"><p className="text-xs text-gray-700">CV (qué tan disparejo)</p><p className="text-xl font-bold tabular-nums text-gray-900">{f(a.cv, 1)} %</p><p className="text-xs text-gray-600">{a.nivelCv} · menos de 10 % es bueno</p></div>
        <div className="rounded-xl border border-gray-200 bg-white p-3"><p className="text-xs text-gray-700">Más chica · más grande</p><p className="text-xl font-bold tabular-nums text-gray-900">{f(a.minimo)} · {f(a.maximo)}</p><p className="text-xs text-gray-600">lb</p></div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-3">
        <p className="font-semibold text-gray-900">¿El promedio es real para la venta? <span className="ml-1">{CONF[a.confiabilidad]}</span></p>
        <p className="text-sm text-gray-800">El promedio real del lote está entre <strong>{f(a.promedioMin)}</strong> y <strong>{f(a.promedioMax)} lb</strong> (±{f(a.errorPct, 1)} %, 95 % de seguridad). Para ±2 % conviene pesar <strong>{a.muestraRecomendada}</strong> aves.</p>
        {a.librasVenta && <p className="mt-1 text-sm text-gray-800">Libras en pie estimadas ({a.librasVenta.aves} aves vivas): <strong>{f(a.librasVenta.estimado)} lb</strong>, entre {f(a.librasVenta.minimo)} y {f(a.librasVenta.maximo)} lb.</p>}
        {a.vsCurva && <p className="mt-1 text-sm text-gray-800">Curva para hoy: {f(a.vsCurva.referencia)} lb · diferencia {a.vsCurva.diferenciaPct >= 0 ? "+" : ""}{f(a.vsCurva.diferenciaPct, 1)} %.</p>}
      </div>

      <ul className="list-disc space-y-1 pl-5 text-sm text-gray-900">{a.conclusiones.map((c) => <li key={c}>{c}</li>)}</ul>

      <div className="rounded-xl border border-gray-200 bg-white p-3">
        <p className="mb-2 text-sm font-semibold text-gray-900">Aves por rango de peso</p>
        <div className="space-y-1">
          {a.rangos.map((x) => {
            const centro = (x.desde + x.hasta) / 2;
            const dentro = Math.abs(centro - a.promedio) / a.promedio <= 0.1;
            return <div key={x.desde} className="flex items-center gap-2 text-xs tabular-nums">
              <span className="w-24 shrink-0 text-gray-700">{f(x.desde, 1)}–{f(x.hasta, 1)} lb</span>
              <span className="h-4 rounded bg-gray-100" style={{ width: "100%" }}><span className={`block h-4 rounded ${dentro ? "bg-emerald-500" : "bg-amber-400"}`} style={{ width: `${(x.aves / maxAves) * 100}%` }} /></span>
              <span className="w-10 shrink-0 text-right text-gray-900">{x.aves}</span>
            </div>;
          })}
        </div>
        <p className="mt-1 text-xs text-gray-600">Verde: rango cerca del promedio. Amarillo: aves más chicas o más grandes.</p>
      </div>

      {a.atipicos.length > 0 && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Revisa: {a.atipicos.map((x) => `#${x.posicion} (${f(x.peso)} lb, ${x.desvio > 0 ? "+" : ""}${x.desvio} %)`).join(" · ")}</p>}
    </div>
  );
}
