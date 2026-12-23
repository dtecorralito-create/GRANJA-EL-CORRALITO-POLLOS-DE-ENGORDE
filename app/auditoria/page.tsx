import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { cambiosDeFila, nombreTabla, TABLAS_AUDITADAS, type FilaAuditoria } from "@/lib/auditoria";
import { ExportarAuditoria } from "@/components/auditoria/ExportarAuditoria";
import { nombrePantalla } from "@/lib/pantallas";

type Parametros = { tab?: string; usuario?: string; rol?: string; tabla?: string; accion?: string; desde?: string; hasta?: string };

const fechaHora = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("es-SV", { timeZone: "America/El_Salvador", dateStyle: "short", timeStyle: "short" }) : "Nunca";

export default async function Auditoria({ searchParams }: { searchParams: Promise<Parametros> }) {
  const { perfil, supabase } = await exigirUsuario("admin");
  // Exclusivo del superadministrador; para cualquier otro la página no existe.
  if (!perfil.es_super) notFound();
  const q = await searchParams;
  const tab = q.tab === "movimientos" || q.tab === "actividad" ? q.tab : "usuarios";

  const { data: usuarios } = await supabase.rpc("usuarios_resumen");
  const listaUsuarios = (usuarios ?? []) as {
    id: string; nombre: string; correo: string; rol: string; activo: boolean; eliminado: boolean; es_super: boolean;
    ultimo_ingreso: string | null; ultimo_movimiento: string | null; movimientos: number; ultima_actividad: string | null;
  }[];
  const nombrePorId = new Map(listaUsuarios.map((u) => [u.id, u.nombre]));

  let movimientos: FilaAuditoria[] = [];
  if (tab === "movimientos") {
    let consulta = supabase.from("auditoria").select("id,fecha,correo,nombre,accion,tabla,id_registro,antes,despues").order("fecha", { ascending: false }).limit(300);
    if (q.usuario) consulta = consulta.eq("usuario", q.usuario);
    if (q.tabla) consulta = consulta.eq("tabla", q.tabla);
    if (q.accion) consulta = consulta.eq("accion", q.accion);
    if (q.desde) consulta = consulta.gte("fecha", `${q.desde}T00:00:00-06:00`);
    if (q.hasta) consulta = consulta.lte("fecha", `${q.hasta}T23:59:59-06:00`);
    const { data } = await consulta;
    movimientos = (data ?? []) as FilaAuditoria[];
  }

  let actividad: { id: number; fecha: string; usuario: string; ruta: string }[] = [];
  if (tab === "actividad") {
    let consulta = supabase.from("actividad").select("id,fecha,usuario,ruta").order("fecha", { ascending: false }).limit(1000);
    if (q.usuario) consulta = consulta.eq("usuario", q.usuario);
    else if (q.rol === "admin" || q.rol === "operario") {
      const ids = listaUsuarios.filter((u) => u.rol === q.rol).map((u) => u.id);
      consulta = consulta.in("usuario", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
    }
    if (q.desde) consulta = consulta.gte("fecha", `${q.desde}T00:00:00-06:00`);
    if (q.hasta) consulta = consulta.lte("fecha", `${q.hasta}T23:59:59-06:00`);
    const { data } = await consulta;
    actividad = data ?? [];
  }

  const pestana = (clave: string, texto: string) => (
    <Link href={`/auditoria?tab=${clave}`} className={`rounded-full px-4 py-2 text-sm font-semibold no-underline ${tab === clave ? "bg-primary text-primary-foreground" : "border border-gray-300 bg-card text-gray-800"}`}>{texto}</Link>
  );
  const filtroUsuario = (
    <label className="grid gap-1 text-sm font-medium text-gray-800">Usuario
      <select name="usuario" defaultValue={q.usuario ?? ""} className="min-h-11 rounded-xl border border-gray-300 bg-card px-3">
        <option value="">Todos</option>
        {listaUsuarios.map((u) => <option key={u.id} value={u.id}>{u.nombre}{u.eliminado ? " (eliminado)" : ""}</option>)}
      </select>
    </label>
  );
  const filtroFechas = <>
    <label className="grid gap-1 text-sm font-medium text-gray-800">Desde<input type="date" name="desde" defaultValue={q.desde ?? ""} className="min-h-11 rounded-xl border border-gray-300 bg-card px-3" /></label>
    <label className="grid gap-1 text-sm font-medium text-gray-800">Hasta<input type="date" name="hasta" defaultValue={q.hasta ?? ""} className="min-h-11 rounded-xl border border-gray-300 bg-card px-3" /></label>
  </>;

  return (
    <main className="mx-auto max-w-6xl space-y-5 p-4 pb-24 sm:p-6">
      <header>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">Solo superadministrador</span>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Auditoría</h1>
        <p className="mt-1 text-gray-700">Quién entró, qué vio y qué cambió. Nadie puede borrar ni modificar este registro.</p>
      </header>
      <nav className="flex flex-wrap gap-2">{pestana("usuarios", "Usuarios")}{pestana("movimientos", "Movimientos")}{pestana("actividad", "Actividad")}</nav>

      {tab === "usuarios" && (
        <section className="overflow-x-auto rounded-2xl border border-gray-200 bg-card">
          <table className="tabla-movil w-full min-w-[720px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-700"><tr><th className="p-3">Usuario</th><th className="p-3">Rol</th><th className="p-3">Estado</th><th className="p-3">Último ingreso</th><th className="p-3">Última pantalla vista</th><th className="p-3">Último cambio</th><th className="p-3 text-right">Cambios</th></tr></thead>
            <tbody>{listaUsuarios.map((u) => (
              <tr key={u.id} className="border-t border-gray-100">
                <td className="fila-titulo p-3"><strong className="text-gray-900">{u.nombre}</strong><br /><span className="text-gray-600">{u.correo}</span></td>
                <td className="p-3 text-gray-800" data-l="Rol">{u.es_super ? "Superadministrador" : u.rol === "admin" ? "Administrador" : "Operario"}</td>
                <td className="p-3" data-l="Estado"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${u.eliminado ? "bg-gray-100 text-gray-700" : u.activo ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>{u.eliminado ? "Eliminado" : u.activo ? "Activo" : "Inactivo"}</span></td>
                <td className="p-3 tabular-nums text-gray-800" data-l="Último ingreso">{fechaHora(u.ultimo_ingreso)}</td>
                <td className="p-3 tabular-nums text-gray-800" data-l="Última pantalla vista">{fechaHora(u.ultima_actividad)}</td>
                <td className="p-3 tabular-nums text-gray-800" data-l="Último cambio">{fechaHora(u.ultimo_movimiento)}</td>
                <td className="p-3 text-right tabular-nums" data-l="Cambios"><Link href={`/auditoria?tab=movimientos&usuario=${u.id}`}>{Number(u.movimientos)}</Link></td>
              </tr>
            ))}</tbody>
          </table>
        </section>
      )}

      {tab === "movimientos" && <>
        <form className="grid grid-cols-1 gap-3 rounded-2xl border border-gray-200 bg-card p-4 sm:grid-cols-3 lg:grid-cols-6">
          <input type="hidden" name="tab" value="movimientos" />
          {filtroUsuario}
          <label className="grid gap-1 text-sm font-medium text-gray-800">Módulo
            <select name="tabla" defaultValue={q.tabla ?? ""} className="min-h-11 rounded-xl border border-gray-300 bg-card px-3"><option value="">Todos</option>{TABLAS_AUDITADAS.map((t) => <option key={t} value={t}>{nombreTabla(t)}</option>)}</select>
          </label>
          <label className="grid gap-1 text-sm font-medium text-gray-800">Acción
            <select name="accion" defaultValue={q.accion ?? ""} className="min-h-11 rounded-xl border border-gray-300 bg-card px-3"><option value="">Todas</option><option>Creó</option><option>Modificó</option><option>Borró</option></select>
          </label>
          {filtroFechas}
          <button type="submit" className="min-h-11 self-end rounded-full bg-primary px-5 font-semibold text-primary-foreground">Filtrar</button>
        </form>
        <div className="flex items-center justify-between gap-3"><p className="text-sm text-gray-700">{movimientos.length} movimientos (máximo 300 por consulta)</p><ExportarAuditoria filas={movimientos} /></div>
        <section className="space-y-2">{movimientos.length ? movimientos.map((m) => (
          <details key={m.id} className="rounded-2xl border border-gray-200 bg-card p-3">
            <summary className="cursor-pointer list-none">
              <span className={`mr-2 rounded-full px-2.5 py-1 text-xs font-semibold ${m.accion === "Borró" ? "bg-red-50 text-red-800" : m.accion === "Creó" ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>{m.accion}</span>
              <strong className="text-gray-900">{nombreTabla(m.tabla)}</strong> <span className="text-gray-700">· {m.id_registro ?? "—"}</span>
              <span className="block text-sm text-gray-600 tabular-nums">{fechaHora(m.fecha)} · {m.nombre ?? m.correo ?? "Sistema"}</span>
            </summary>
            <table className="mt-3 w-full text-left text-sm"><thead className="text-gray-700"><tr><th className="py-1 pr-2">Campo</th><th className="py-1 pr-2">Antes</th><th className="py-1">Después</th></tr></thead>
              <tbody>{cambiosDeFila(m).map((c) => <tr key={c.campo} className="border-t border-gray-100 align-top"><td className="py-1 pr-2 font-medium text-gray-900">{c.campo}</td><td className="break-all py-1 pr-2 text-gray-700">{c.antes}</td><td className="break-all py-1 text-gray-900">{c.despues}</td></tr>)}</tbody>
            </table>
          </details>
        )) : <p className="rounded-2xl border border-gray-200 bg-card p-4 text-gray-700">Sin movimientos para estos filtros.</p>}</section>
      </>}

      {tab === "actividad" && <>
        <form className="grid grid-cols-1 gap-3 rounded-2xl border border-gray-200 bg-card p-4 sm:grid-cols-3 lg:grid-cols-6">
          <input type="hidden" name="tab" value="actividad" />
          <label className="grid gap-1 text-sm font-medium text-gray-800">Rol
            <select name="rol" defaultValue={q.rol ?? ""} className="min-h-11 rounded-xl border border-gray-300 bg-card px-3"><option value="">Todos</option><option value="admin">Administradores</option><option value="operario">Operarios</option></select>
          </label>
          {filtroUsuario}{filtroFechas}
          <button type="submit" className="min-h-11 self-end rounded-full bg-primary px-5 font-semibold text-primary-foreground">Filtrar</button>
        </form>
        {actividad.length > 0 && <section className="grid gap-3 sm:grid-cols-2">{[...new Set(actividad.map((a) => a.usuario))].map((uid) => {
          const suyas = actividad.filter((a) => a.usuario === uid);
          const pantallas = [...new Set(suyas.map((a) => nombrePantalla(a.ruta)))];
          return <article key={uid} className="rounded-2xl border border-gray-200 bg-card p-4">
            <p className="font-semibold text-gray-900">{nombrePorId.get(uid) ?? "Usuario"}</p>
            <p className="text-sm text-gray-700 tabular-nums">{suyas.length} vista(s) · {pantallas.length} pantalla(s) distinta(s) · última: {fechaHora(suyas[0].fecha)}</p>
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-gray-800">{pantallas.slice(0, 12).map((p) => <li key={p}>{p}</li>)}</ul>
            {pantallas.length > 12 && <p className="mt-1 text-xs text-gray-600">y {pantallas.length - 12} más…</p>}
          </article>;
        })}</section>}
        <section className="overflow-x-auto rounded-2xl border border-gray-200 bg-card">
          <table className="tabla-movil w-full min-w-[560px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-700"><tr><th className="p-3">Fecha y hora</th><th className="p-3">Usuario</th><th className="p-3">Pantalla consultada</th></tr></thead>
            <tbody>{actividad.length ? actividad.map((a) => (
              <tr key={a.id} className="border-t border-gray-100"><td className="p-3 tabular-nums text-gray-800" data-l="Fecha y hora">{fechaHora(a.fecha)}</td><td className="p-3 text-gray-900" data-l="Usuario">{nombrePorId.get(a.usuario) ?? a.usuario}</td><td className="p-3 text-gray-900" data-l="Pantalla">{nombrePantalla(a.ruta)}</td></tr>
            )) : <tr><td colSpan={3} className="p-4 text-gray-700">Sin actividad para estos filtros.</td></tr>}</tbody>
          </table>
        </section>
      </>}
    </main>
  );
}
