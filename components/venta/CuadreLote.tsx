"use client";

import { useId, useRef, useState, useTransition } from "react";
import { guardarCuadre } from "@/app/ventas/actions";
import { estadoGeneral, estadoParte, leerAves, leerMonto, textoDiferencia, type dineroDelLote, type EstadoCuadre, type FilaCuadre } from "@/lib/cuadre";

export type DatosCuadreLote = { id: string; nombre: string; iniciales: number; bajas: number; vendidas: number; vivas: number; ventas: ReturnType<typeof dineroDelLote>; cuadres: FilaCuadre[] };

const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const num = (n: number) => n.toLocaleString("en-US");
const cuando = (iso: string) => new Intl.DateTimeFormat("es-SV", { timeZone: "America/El_Salvador", day: "2-digit", month: "2-digit", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
const TONO: Record<EstadoCuadre, string> = { "Por cuadrar": "atención", Cuadrado: "bien", Descuadre: "mal" };
const valorDe = (parte: "Aves" | "Dinero", n: number) => parte === "Dinero" ? usd(n) : num(n);

function Cuenta({ filas, total }: { filas: [string, string][]; total: [string, string] }) {
  return <dl className="m-0 tabular-nums">{filas.map(([t, v]) => <div key={t} className="flex justify-between gap-3 py-1"><dt className="text-gray-700">{t}</dt><dd className="m-0">{v}</dd></div>)}<div className="mt-1 flex justify-between gap-3 border-t border-gray-300 pt-2 font-bold"><dt>{total[0]}</dt><dd className="m-0">{total[1]}</dd></div></dl>;
}

function Parte({ parte, titulo, pregunta, ayuda, esperado, ultimo, texto, cambiar, contado, children }: { parte: "Aves" | "Dinero"; titulo: string; pregunta: string; ayuda?: string; esperado: number; ultimo?: FilaCuadre; texto: string; cambiar: (t: string) => void; contado: number | null; children: React.ReactNode }) {
  const id = useId();
  const invalido = Number.isNaN(contado);
  const estado = estadoParte(esperado, ultimo);
  const diferencia = contado == null || invalido ? null : contado - esperado;
  return <section className="border-t border-gray-200 pt-3"><h4 className="m-0 mb-1 font-bold">{titulo}</h4>{children}
    <label htmlFor={id} className="mt-3 block font-semibold">{pregunta}</label>
    {ayuda && <p id={`${id}-ayuda`} className="m-0 text-sm text-gray-600">{ayuda}</p>}
    <input id={id} value={texto} onChange={(e) => cambiar(e.target.value)} inputMode={parte === "Aves" ? "numeric" : "decimal"} autoComplete="off" aria-invalid={invalido} aria-describedby={ayuda ? `${id}-ayuda ${id}-res` : `${id}-res`} className="mt-1 min-h-12 w-full rounded-xl border border-gray-400 bg-card px-3 text-lg font-semibold tabular-nums text-gray-900" />
    <p id={`${id}-res`} aria-live="polite" className="m-0 mt-2 min-h-6">{invalido ? <span className="font-semibold text-red-700">{parte === "Aves" ? "Escribe solo un número entero." : "Escribe un monto como 1250.50."}</span>
      : diferencia != null ? <strong className={diferencia === 0 ? "text-green-700" : "text-red-700"}>{textoDiferencia(parte, diferencia)}</strong>
      : ultimo ? <span className="text-gray-700">Último conteo, {cuando(ultimo.created_at)}: <strong className={Number(ultimo.diferencia) === 0 ? "text-green-700" : "text-red-700"}>{textoDiferencia(parte, Number(ultimo.diferencia))}</strong>.{estado === "Por cuadrar" && " Desde entonces hubo cambios; cuenta otra vez."}</span>
      : <span className="text-gray-600">Aún no se ha contado.</span>}</p>
  </section>;
}

export function CuadreLote({ datos: d, admin }: { datos: DatosCuadreLote; admin: boolean }) {
  const [aves, setAves] = useState("");
  const [dinero, setDinero] = useState("");
  const [obs, setObs] = useState("");
  const [aviso, setAviso] = useState<{ ok: boolean; mensaje: string } | null>(null);
  const [guardando, iniciar] = useTransition();
  // El mismo número de operación hasta que se guarde: un doble toque o un reintento no duplica el conteo.
  const operacion = useRef("");
  const idObs = useId();
  const contadoAves = leerAves(aves), contadoDinero = admin ? leerMonto(dinero) : null;
  const ultimo = (parte: string) => d.cuadres.find((c) => c.parte === parte);
  const estado = estadoGeneral([estadoParte(d.vivas, ultimo("Aves")), ...(admin ? [estadoParte(d.ventas.cobrado, ultimo("Dinero"))] : [])]);
  const listo = (contadoAves != null || contadoDinero != null) && !Number.isNaN(contadoAves) && !Number.isNaN(contadoDinero);
  const pend = d.ventas.porAutorizar;
  const cambiar = (f: (t: string) => void) => (t: string) => { f(t); setAviso(null); operacion.current = ""; };

  const guardar = () => iniciar(async () => {
    operacion.current ||= crypto.randomUUID();
    try {
      const r = await guardarCuadre({ idLote: d.id, aves: contadoAves, dinero: contadoDinero, vioAves: d.vivas, vioDinero: admin ? d.ventas.cobrado : null, obs, idOperacion: operacion.current });
      setAviso(r);
      if (r.ok) { setAves(""); setDinero(""); setObs(""); operacion.current = ""; }
    } catch { setAviso({ ok: false, mensaje: "No se pudo guardar el cuadre. Revisa tu conexión y toca Guardar otra vez." }); }
  });

  return <article className="tarjeta flex flex-col gap-3">
    <header className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><h3 className="m-0 text-lg font-bold leading-tight">{d.nombre}</h3><p className="m-0 text-sm text-gray-600 [overflow-wrap:anywhere]">{d.id}</p></div><span className={`semaforo semaforo-${TONO[estado]}`}>{estado}</span></header>
    <form className="flex flex-1 flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (listo && !guardando) guardar(); }}>
      <Parte parte="Aves" titulo="Aves" pregunta="¿Cuántas aves contaste?" esperado={d.vivas} ultimo={ultimo("Aves")} texto={aves} cambiar={cambiar(setAves)} contado={contadoAves}>
        <Cuenta filas={[["Entraron", num(d.iniciales)], ["Bajas", `− ${num(d.bajas)}`], ["Vendidas", `− ${num(d.vendidas)}`]]} total={["Deben quedar", num(d.vivas)]} />
      </Parte>
      {admin && <Parte parte="Dinero" titulo="Dinero de las ventas" pregunta="¿Cuánto dinero recibiste?" ayuda="Suma efectivo y transferencias de estas ventas, aunque ya lo hayas gastado." esperado={d.ventas.cobrado} ultimo={ultimo("Dinero")} texto={dinero} cambiar={cambiar(setDinero)} contado={contadoDinero}>
        <Cuenta filas={[["Vendido", usd(d.ventas.vendido)], ["Te deben", `− ${usd(d.ventas.deben)}`]]} total={["Debes haber recibido", usd(d.ventas.cobrado)]} />
      </Parte>}
      {pend.ventas > 0 && <p className="m-0 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Fuera del cuadre: {pend.ventas} {pend.ventas === 1 ? "venta" : "ventas"} por autorizar, {num(pend.aves)} aves{admin ? `, ${usd(pend.monto)}` : ""}.</p>}
      {listo && <div><label htmlFor={idObs} className="block font-semibold">Nota (opcional)</label><input id={idObs} value={obs} maxLength={300} onChange={(e) => cambiar(setObs)(e.target.value)} className="mt-1 min-h-12 w-full rounded-xl border border-gray-400 bg-card px-3 text-base text-gray-900" /></div>}
      {aviso && <p role={aviso.ok ? "status" : "alert"} className={`m-0 rounded-xl p-3 ${aviso.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>{aviso.mensaje}</p>}
      <button className="boton boton-secundario mt-auto w-full disabled:cursor-not-allowed disabled:opacity-50" disabled={!listo || guardando}>{guardando ? "Guardando…" : "Guardar cuadre"}</button>
    </form>
    {d.cuadres.length > 0 && <details><summary className="flex min-h-11 cursor-pointer items-center font-semibold">Ver conteos anteriores</summary><ul className="m-0 list-none divide-y divide-gray-200 p-0 text-sm">{d.cuadres.map((c) => <li key={c.id} className="py-2"><strong className={Number(c.diferencia) === 0 ? "text-green-700" : "text-red-700"}>{textoDiferencia(c.parte, Number(c.diferencia))}</strong><span className="block tabular-nums text-gray-700">{c.parte}: contado {valorDe(c.parte, Number(c.contado))}, esperado {valorDe(c.parte, Number(c.esperado))}</span><span className="block text-gray-600">{cuando(c.created_at)}{c.nombre ? `, ${c.nombre}` : ""}{c.obs ? `. ${c.obs}` : ""}</span></li>)}</ul></details>}
  </article>;
}
