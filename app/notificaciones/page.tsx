import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { enviarAviso } from "./actions";
import { ActivarAvisos } from "@/components/avisos/ActivarAvisos";

const fechaHora = (iso: string) => new Date(iso).toLocaleString("es-SV", { timeZone: "America/El_Salvador", dateStyle: "short", timeStyle: "short" });

export default async function Notificaciones({ searchParams }: { searchParams: Promise<{ error?: string; enviados?: string; fallidos?: string }> }) {
  const { perfil, supabase } = await exigirUsuario("admin");
  if (!perfil.es_super) notFound();
  const q = await searchParams;

  const [{ data: usuarios }, { data: lotes }, { data: telefonos }, { data: historial }] = await Promise.all([
    supabase.from("perfiles").select("id,nombre,rol").eq("activo", true).eq("eliminado", false).order("nombre"),
    supabase.from("v_lotes").select("id_lote").eq("estado", "Activo").order("fecha_ingreso", { ascending: false }),
    supabase.from("push_suscripciones").select("usuario"),
    supabase.from("avisos_enviados").select("id,fecha,titulo,mensaje,destino,enviados,fallidos").order("fecha", { ascending: false }).limit(30),
  ]);
  const telefonosPorUsuario = new Map<string, number>();
  for (const t of telefonos ?? []) telefonosPorUsuario.set(t.usuario, (telefonosPorUsuario.get(t.usuario) ?? 0) + 1);
  const nombre = new Map((usuarios ?? []).map((u) => [u.id, u.nombre]));
  const textoDestino = (d: string) => (d === "todos" ? "Todos" : d === "operario" ? "Operarios" : d === "admin" ? "Administradores" : nombre.get(d) ?? "Un usuario");
  const campo = "min-h-12 w-full rounded-xl border border-gray-300 bg-white px-3 text-base";

  return (
    <main className="mx-auto max-w-3xl space-y-5 p-4 pb-24 sm:p-6">
      <header>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">Solo superadministrador</span>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Enviar aviso</h1>
        <p className="mt-1 text-gray-700">Llega como notificación a los teléfonos que activaron los avisos.</p>
      </header>
      {q.error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{q.error}</p>}
      {q.enviados !== undefined && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-emerald-900">Aviso enviado a {q.enviados} teléfono(s){Number(q.fallidos) > 0 ? ` · ${q.fallidos} no se pudieron entregar` : ""}.</p>}

      <form action={enviarAviso} className="tarjeta space-y-4 p-4">
        <label className="grid gap-1 font-medium text-gray-900">Título<input name="titulo" maxLength={80} required placeholder="Ej.: Vacunación mañana" className={campo} /></label>
        <label className="grid gap-1 font-medium text-gray-900">Mensaje<textarea name="mensaje" maxLength={300} required rows={3} placeholder="Ej.: Lleguen a las 6 a. m. para vacunar el lote." className="w-full rounded-xl border border-gray-300 bg-white p-3 text-base" /></label>
        <label className="grid gap-1 font-medium text-gray-900">Para
          <select name="destino" defaultValue="todos" className={campo}>
            <option value="todos">Todos</option>
            <option value="operario">Solo operarios</option>
            <option value="admin">Solo administradores</option>
            {(usuarios ?? []).map((u) => <option key={u.id} value={u.id}>{u.nombre} ({telefonosPorUsuario.get(u.id) ?? 0} teléfono/s)</option>)}
          </select>
        </label>
        <label className="grid gap-1 font-medium text-gray-900">Al tocar el aviso, abrir
          <select name="enlace" defaultValue="/" className={campo}>
            <option value="/">Inicio</option>
            <option value="/diario">Registro diario</option>
            <option value="/ventas">Ventas</option>
            <option value="/avisos">Avisos de la granja</option>
            {(lotes ?? []).map((l) => <option key={l.id_lote} value={`/lotes/${encodeURIComponent(l.id_lote)}`}>Lote {l.id_lote}</option>)}
          </select>
        </label>
        <button type="submit" className="min-h-12 w-full rounded-full bg-emerald-600 font-semibold text-white">Enviar aviso</button>
      </form>

      <ActivarAvisos />

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-gray-900">Avisos enviados</h2>
        {(historial ?? []).length ? (historial ?? []).map((a) => (
          <article key={a.id} className="tarjeta p-3">
            <p className="font-semibold text-gray-900">{a.titulo}</p>
            <p className="text-gray-800">{a.mensaje}</p>
            <p className="mt-1 text-sm text-gray-600 tabular-nums">{fechaHora(a.fecha)} · Para: {textoDestino(a.destino)} · {a.enviados} entregado(s){a.fallidos ? ` · ${a.fallidos} fallido(s)` : ""}</p>
          </article>
        )) : <p className="tarjeta p-4 text-gray-700">Todavía no has enviado avisos.</p>}
      </section>
    </main>
  );
}
