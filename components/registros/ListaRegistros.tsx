"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { borrarRegistros } from "@/app/registros/actions";

export type FilaLista = { clave: string; tipo: string; slug: string; id: string; fecha: string; lote: string; resumen: string; monto: string | null; href: string };

// Lista de registros. El admin puede marcar varios y borrarlos de una vez.
export function ListaRegistros({ filas, admin }: { filas: FilaLista[]; admin: boolean }) {
  const router = useRouter();
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [pendiente, iniciar] = useTransition();
  const todosMarcados = filas.length > 0 && filas.every((f) => marcados.has(f.clave));
  const seleccion = useMemo(() => filas.filter((f) => marcados.has(f.clave)), [filas, marcados]);

  const alternar = (clave: string) => setMarcados((actual) => {
    const nuevo = new Set(actual);
    if (nuevo.has(clave)) nuevo.delete(clave);
    else nuevo.add(clave);
    return nuevo;
  });
  const alternarTodos = () => setMarcados(todosMarcados ? new Set() : new Set(filas.map((f) => f.clave)));

  function borrar() {
    if (!seleccion.length) return;
    if (!window.confirm(`¿Borrar ${seleccion.length} registro(s)? Esta acción no se puede deshacer. Al borrar un Diario también se borra su salida de bodega.`)) return;
    setMensaje(null);
    iniciar(async () => {
      const r = await borrarRegistros(seleccion.map((f) => ({ tipo: f.slug, id: f.id })));
      setMarcados(new Set());
      setMensaje(r.errores.length
        ? { tipo: "error", texto: `Se borraron ${r.borrados}. No se pudieron borrar algunos: ${r.errores.join(" · ")}` }
        : { tipo: "ok", texto: `Se borraron ${r.borrados} registro(s).` });
      router.refresh();
    });
  }

  const casilla = (f: FilaLista) => admin && (
    <input type="checkbox" className="h-5 w-5 accent-emerald-600" aria-label={`Seleccionar ${f.tipo} del ${f.fecha}`} checked={marcados.has(f.clave)} onChange={() => alternar(f.clave)} />
  );

  return (
    <>
      {mensaje && <p role="status" className={`rounded-xl p-3 ${mensaje.tipo === "ok" ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`}>{mensaje.texto}</p>}
      {admin && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-medium text-gray-800">
            <input type="checkbox" className="h-5 w-5 accent-emerald-600" checked={todosMarcados} onChange={alternarTodos} />
            Seleccionar todos ({filas.length})
          </label>
          {seleccion.length > 0 && (
            <button type="button" onClick={borrar} disabled={pendiente} className="min-h-11 rounded-full bg-red-600 px-5 font-semibold text-white disabled:opacity-60">
              {pendiente ? "Borrando…" : `Borrar seleccionados (${seleccion.length})`}
            </button>
          )}
        </div>
      )}
      <div className="hidden overflow-hidden rounded-xl border bg-white lg:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-gray-50"><tr>{admin && <th className="w-10 px-4 py-3" />}{["Fecha", "Tipo", "Lote", "Resumen", ...(admin ? ["Monto"] : [])].map((t) => <th className="px-4 py-3 font-medium" key={t}>{t}</th>)}</tr></thead>
          <tbody>{filas.map((f) => (
            <tr className={`border-b last:border-0 ${marcados.has(f.clave) ? "bg-red-50" : "hover:bg-gray-50"}`} key={f.clave}>
              {admin && <td className="px-4 py-3">{casilla(f)}</td>}
              <td className="px-4 py-3 tabular-nums">{f.fecha}</td><td className="px-4 py-3">{f.tipo}</td><td className="px-4 py-3">{f.lote}</td>
              <td className="px-4 py-3"><Link className="underline-offset-4 hover:underline" href={f.href}>{f.resumen}</Link></td>
              {admin && <td className="px-4 py-3 tabular-nums">{f.monto ?? "—"}</td>}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="grid gap-3 lg:hidden">{filas.map((f) => (
        <div key={f.clave} className={`tarjeta flex items-start gap-3 p-4 ${marcados.has(f.clave) ? "ring-2 ring-red-300" : ""}`}>
          {admin && <div className="pt-1">{casilla(f)}</div>}
          <Link href={f.href} className="block min-w-0 flex-1 no-underline">
            <div className="flex justify-between gap-3"><strong className="text-gray-900">{f.tipo}</strong><time className="tabular-nums text-sm text-gray-600">{f.fecha}</time></div>
            <p className="mt-1 text-sm text-gray-800">{f.resumen}</p>
            <p className="mt-2 text-xs text-gray-600">{f.lote}{admin && f.monto ? ` · ${f.monto}` : ""}</p>
          </Link>
        </div>
      ))}</div>
    </>
  );
}
