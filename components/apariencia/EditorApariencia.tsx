"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { publicarApariencia } from "@/app/apariencia/actions";
import { cssTema, TAMANOS_LETRA, TEMAS, variablesTema, type Apariencia } from "@/lib/tema";

const BASE: Apariencia = { fondo: "#f3f4f6", principal: "#059669" };
const igual = (a: Apariencia | null, b: Apariencia | null) => a?.fondo === b?.fondo && a?.principal === b?.principal;

function pintar(tema: Apariencia | null) {
  const estilo = document.getElementById("tema-granja");
  if (estilo) estilo.textContent = cssTema(tema);
}

function Muestra({ tema }: { tema: Apariencia | null }) {
  const v = tema ? variablesTema(tema) : null;
  return <span aria-hidden="true" className="grid h-16 w-full content-center gap-1.5 rounded-lg border border-gray-300 px-3" style={{ background: v?.fondo ?? "#f3f4f6" }}>
    <span className="block h-5 rounded border" style={{ background: v?.card ?? "#ffffff", borderColor: v?.border ?? "#e5e7eb" }} />
    <span className="block h-3 w-1/2 rounded-full" style={{ background: v?.primary ?? "#059669" }} />
  </span>;
}

export default function EditorApariencia({ esSuper, publicada, letraInicial }: { esSuper: boolean; publicada: Apariencia | null; letraInicial: string }) {
  const [actual, setActual] = useState(publicada);
  const [tema, setTema] = useState(publicada);
  const [letra, setLetra] = useState(letraInicial);
  const [aviso, setAviso] = useState<{ ok: boolean; mensaje: string } | null>(null);
  const [pendiente, iniciar] = useTransition();
  const guardada = useRef(publicada);

  // Al salir sin publicar, la pantalla vuelve a los colores que ven todos.
  useEffect(() => () => pintar(guardada.current), []);

  const probar = (nuevo: Apariencia | null) => { setTema(nuevo); setAviso(null); pintar(nuevo); };
  const cambiarLetra = (valor: string) => {
    setLetra(valor);
    document.cookie = `letra=${valor};path=/;max-age=31536000;samesite=lax`;
    document.documentElement.style.fontSize = `${valor}%`;
  };
  const publicar = () => iniciar(async () => {
    const r = await publicarApariencia(tema).catch(() => ({ ok: false, mensaje: "No se pudieron guardar los colores. Revisa tu conexión." }));
    if (r.ok) { guardada.current = tema; setActual(tema); }
    setAviso(r);
  });

  const opciones: { nombre: string; tema: Apariencia | null }[] = [{ nombre: "Original", tema: null }, ...TEMAS.map((t) => ({ nombre: t.nombre, tema: { fondo: t.fondo, principal: t.principal } }))];
  const cambios = !igual(tema, actual);

  return <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
    {esSuper && <>
      <section className="tarjeta">
        <h2 className="mb-3 font-semibold">Elige un tema</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{opciones.map((o) => <button key={o.nombre} type="button" aria-pressed={igual(o.tema, tema)} onClick={() => probar(o.tema)}
          className={`grid gap-2 rounded-xl border-2 bg-card p-2 text-center font-semibold text-gray-900 ${igual(o.tema, tema) ? "border-emerald-700" : "border-gray-200"}`}>
          <Muestra tema={o.tema} />{o.nombre}{igual(o.tema, tema) && <span className="sr-only"> (elegido)</span>}
        </button>)}</div>
      </section>
      <section className="tarjeta">
        <h2 className="mb-3 font-semibold">O pon tus colores</h2>
        {([["fondo", "Fondo", "Detrás de las tarjetas"], ["principal", "Botones", "Botones y menú activo"]] as const).map(([clave, nombre, detalle]) =>
          <label key={clave} className="flex min-h-16 items-center justify-between gap-4 border-b border-gray-200 py-2">
            <span><strong className="block text-gray-900">{nombre}</strong><span className="text-sm text-gray-600">{detalle}</span></span>
            <input type="color" className="selector-color" value={(tema ?? BASE)[clave]} onChange={(e) => probar({ ...(tema ?? BASE), [clave]: e.target.value })} />
          </label>)}
        <p className="mt-3 text-sm text-gray-600">El color del texto se ajusta solo para que siempre se lea. El verde, amarillo y rojo de los semáforos conservan su significado.</p>
        <p className="text-sm font-medium text-gray-900">{cambios ? "Vista previa: solo tú ves estos colores." : "Estos son los colores que ven todos."}</p>
        <div className="acciones">
          <button type="button" className="boton disabled:opacity-60" disabled={!cambios || pendiente} onClick={publicar}>{pendiente ? "Publicando…" : "Publicar para todos"}</button>
          {cambios && <button type="button" className="boton boton-secundario" disabled={pendiente} onClick={() => probar(actual)}>Descartar</button>}
        </div>
        {aviso && <p role="status" className={`aviso mt-4 ${aviso.ok ? "aviso-exito" : "aviso-error"}`}>{aviso.mensaje}</p>}
      </section>
    </>}
    <section className="tarjeta">
      <h2 className="mb-3 font-semibold">Tamaño de letra en este equipo</h2>
      <div className="grid grid-cols-3 gap-2">{TAMANOS_LETRA.map((t) => <button key={t.valor} type="button" aria-pressed={letra === t.valor} onClick={() => cambiarLetra(t.valor)}
        className={`min-h-12 rounded-xl border px-2 font-semibold ${letra === t.valor ? "border-transparent bg-primary text-primary-foreground" : "border-gray-300 bg-card text-gray-900"}`}>{t.nombre}</button>)}</div>
      <p className="mb-0 mt-3 text-sm text-gray-600">Solo cambia en este celular o computadora.</p>
    </section>
  </div>;
}
