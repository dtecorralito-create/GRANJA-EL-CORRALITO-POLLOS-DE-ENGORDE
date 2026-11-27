import Link from "next/link";
import { notFound } from "next/navigation";
import { Aviso, EstadoVacio, PestanasControl, Tarjeta } from "@/components/ui";
import { ConfirmarBorradoSanidad } from "@/components/sanidad/ConfirmarBorradoSanidad";
import { FormularioTratamiento } from "@/components/sanidad/FormularioTratamiento";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { retiroActivo } from "@/lib/sanidad";
import { borrarTratamiento, guardarTratamiento } from "./actions";

const fechaLegible = (fecha: string) => new Date(`${fecha}T00:00:00`).toLocaleDateString("es-EC");

export default async function Tratamientos({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; mensaje?: string; id_operacion?: string }> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const idLote = decodeURIComponent(id);
  const { supabase, perfil } = await exigirUsuario();
  const { data: lote } = await supabase.from("lotes").select("id_lote,estado").eq("id_lote", idLote).maybeSingle();
  if (!lote) notFound();
  const admin = perfil.rol === "admin";
  const columnas = "id,id_lote,fecha,tipo,producto,dosis,unidad,via,duracion_dias,hora,dias_retiro,fecha_fin_retiro,num_factura,obs,created_at";
  const { data: registros } = await supabase.from("sanidad").select(columnas).eq("id_lote", idLote).order("fecha", { ascending: false }).order("created_at", { ascending: false });
  const { data: montos } = admin ? await supabase.from("v_sanidad_admin").select("id,monto_usd").eq("id_lote", idLote) : { data: [] };
  const montoPorId = new Map((montos ?? []).map((fila) => [fila.id, Number(fila.monto_usd ?? 0)]));
  const retiro = retiroActivo((registros ?? []).map((r) => ({ fecha: r.fecha, dias_retiro: r.dias_retiro, producto: r.producto })), hoyGranja());
  const diasMarcados = new Set((registros ?? []).map((r) => r.fecha));
  const totalMes = hoyGranja().slice(0, 7);
  return <main className="panel space-y-4">
    <Link href={`/lotes/${encodeURIComponent(id)}/control`}>← Volver a Control</Link>
    <PestanasControl id={idLote} activa="Tratamientos" />
    {query.error && <Aviso>{query.error}</Aviso>}{query.mensaje && <Aviso tipo="exito">{query.mensaje}</Aviso>}
    {retiro && <Aviso>Retiro sanitario activo por {retiro.producto || "tratamiento"}. No se pueden autorizar ventas hasta el {fechaLegible(retiro.fin)}.</Aviso>}
    <Tarjeta><h1>Tratamientos del lote</h1><p>Registra vacunas, vitaminas, medicinas y otros eventos de sanidad.</p>
      {lote.estado === "Activo" ? <FormularioTratamiento action={guardarTratamiento} loteId={idLote} fecha={hoyGranja()} admin={admin} idOperacion={query.id_operacion ?? crypto.randomUUID()} /> : <Aviso>El lote está cerrado; no admite nuevos tratamientos.</Aviso>}
    </Tarjeta>
    <Tarjeta><h2>Calendario · {new Date(`${totalMes}-01T00:00:00`).toLocaleDateString("es-EC", { month: "long", year: "numeric" })}</h2>
      <div className="grid grid-cols-7 gap-1 text-center text-sm" aria-label="Calendario de tratamientos">{["L", "M", "X", "J", "V", "S", "D"].map((dia) => <span key={dia} className="font-semibold">{dia}</span>)}{Array.from({ length: (new Date(`${totalMes}-01T00:00:00`).getDay() + 6) % 7 }, (_, i) => <span key={`v-${i}`} />)}{Array.from({ length: new Date(Number(totalMes.slice(0, 4)), Number(totalMes.slice(5, 7)), 0).getDate() }, (_, i) => { const dia = `${totalMes}-${String(i + 1).padStart(2, "0")}`; return <span key={dia} className={`rounded-md p-2 tabular-nums ${diasMarcados.has(dia) ? "bg-emerald-100 font-semibold text-emerald-900" : "bg-slate-50"}`} title={diasMarcados.has(dia) ? "Con tratamiento registrado" : undefined}>{i + 1}</span>; })}</div>
    </Tarjeta>
    <section className="space-y-3"><h2>Historial de tratamientos</h2>{registros?.length ? registros.map((registro) => <Tarjeta key={registro.id}>
      <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="tabular-nums text-sm text-slate-600">{fechaLegible(registro.fecha)}{registro.hora ? ` · ${registro.hora.slice(0, 5)}` : ""}</p><h3>{registro.producto}</h3><p>{registro.tipo} · {registro.dosis || "—"} {registro.unidad || ""} · {registro.via || "Sin vía"}</p><p>Duración: {registro.duracion_dias ?? 0} días · Retiro: {registro.dias_retiro} días · Hasta {fechaLegible(registro.fecha_fin_retiro)}</p>{registro.num_factura && <p>Factura: {registro.num_factura}</p>}{registro.obs && <p>{registro.obs}</p>}{admin && <strong className="tabular-nums">${(montoPorId.get(registro.id) ?? 0).toFixed(2)}</strong>}</div>
        {admin && <ConfirmarBorradoSanidad action={borrarTratamiento} idLote={idLote} id={registro.id} />}
      </div>
    </Tarjeta>) : <EstadoVacio titulo="Sin tratamientos" detalle="Los eventos de sanidad aparecerán aquí al registrarlos." />}</section>
  </main>;
}
