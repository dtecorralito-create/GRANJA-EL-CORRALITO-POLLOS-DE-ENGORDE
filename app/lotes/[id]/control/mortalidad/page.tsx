import { Acordeon } from "@/components/ui/Acordeon";
import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { resumirBajas } from "@/lib/bajas-resumen";
import { FormularioBajas } from "@/components/bajas/FormularioBajas";
import { Aviso, Semaforo, Tarjeta, EstadoVacio } from "@/components/ui";
import { borrarBaja } from "./actions";

const fecha = (iso: string) => new Intl.DateTimeFormat("es-SV", { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(`${iso}T00:00:00Z`));

export default async function Mortalidad({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; guardado?: string; id_operacion?: string }> }) {
  const id = decodeURIComponent((await params).id);
  const query = await searchParams;
  const { perfil, supabase } = await exigirUsuario();
  const [{ data: lote }, { data: resumen }, { data: bajas }, { data: parametros }, { data: diarios }] = await Promise.all([
    supabase.from("v_lotes").select("id_lote,estado,aves_iniciales").eq("id_lote", id).maybeSingle(),
    supabase.from("v_lotes_resumen").select("aves_vivas").eq("id_lote", id).maybeSingle(),
    supabase.from("bajas").select("id_baja,fecha,motivo,num_ave").eq("id_lote", id).order("fecha", { ascending: false }).order("created_at", { ascending: false }).limit(2000),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["MORT_VERDE", "MORT_ROJO"]),
    supabase.from("registro_diario").select("fecha,mortalidad").eq("id_lote", id).gt("mortalidad", 0),
  ]);
  if (!lote) notFound();
  const registros = bajas ?? [];
  const mortalidad = resumirBajas(registros, Number(lote.aves_iniciales));
  const valores = Object.fromEntries((parametros ?? []).map((p) => [p.nombre, Number(p.valor)]));
  const verde = valores.MORT_VERDE ?? 4;
  const rojo = valores.MORT_ROJO ?? 6;
  const estado = mortalidad.porcentaje <= verde ? "Bien" : mortalidad.porcentaje <= rojo ? "Atención" : "Mal";
  const vivas = Number(resumen?.aves_vivas ?? Math.max(0, Number(lote.aves_iniciales) - mortalidad.total));
  const combinadas = new Map<string, number>();
  for (const baja of registros) combinadas.set(baja.fecha, (combinadas.get(baja.fecha) ?? 0) + 1);
  for (const diario of diarios ?? []) combinadas.set(diario.fecha, (combinadas.get(diario.fecha) ?? 0) + Number(diario.mortalidad ?? 0));
  const semanas = new Map<string, number>();
  for (const [dia, cantidad] of combinadas) {
    const inicio = new Date(`${dia}T00:00:00Z`);
    inicio.setUTCDate(inicio.getUTCDate() - (inicio.getUTCDay() + 6) % 7);
    const semana = inicio.toISOString().slice(0, 10);
    semanas.set(semana, (semanas.get(semana) ?? 0) + cantidad);
  }
  return <main className="panel panel-formulario">
    <header className="cabecera-formulario tema-mortalidad"><h1>Mortalidad</h1><p>{id} · {vivas.toLocaleString("es-SV")} aves vivas</p></header>
    {query.error && <Aviso>{query.error}</Aviso>}
    {query.guardado && <Aviso tipo="exito">{query.guardado === "repetido" ? "Ya estaba registrado." : query.guardado === "borrada" ? "Baja eliminada." : "Bajas guardadas correctamente."}</Aviso>}
    <Acordeon titulo="Registrar bajas" detalle="Cantidad, motivo y pesos" abierto>
      <FormularioBajas idLote={id} hoy={hoyGranja()} vivas={vivas} idOperacion={query.id_operacion ?? randomUUID()} />
    </Acordeon>
    <Tarjeta><h2>Mortalidad acumulada</h2><p className="kpi-grande">{mortalidad.total.toLocaleString("es-SV")} aves · {mortalidad.porcentaje.toFixed(2)}%</p><Semaforo estado={estado} /><p>Verde: hasta {verde}% · Rojo: más de {rojo}%</p>
      <h3>Bajas por motivo</h3>{mortalidad.porMotivo.length ? mortalidad.porMotivo.map((x) => <p key={x.motivo}>{x.motivo} · {x.cantidad} aves</p>) : <p>Sin bajas registradas.</p>}
      <h3>Bajas por semana</h3>{[...semanas].sort(([a], [b]) => b.localeCompare(a)).map(([inicio, cantidad]) => <p key={inicio}>Desde {fecha(inicio)} · {cantidad} aves</p>)}
    </Tarjeta>
    <Tarjeta><h2>Historial de bajas</h2>{registros.length ? registros.map((b) => <div key={b.id_baja} className="fila-historial"><span>{fecha(b.fecha)} · {b.motivo}</span>{perfil.rol === "admin" && lote.estado === "Activo" && <form action={borrarBaja}><input type="hidden" name="id_lote" value={id} /><input type="hidden" name="id_baja" value={b.id_baja} /><button className="boton boton-secundario" type="submit">Borrar</button></form>}</div>) : <EstadoVacio titulo="Sin bajas registradas" detalle="El historial aparecerá aquí al registrar mortalidad." />}</Tarjeta>
  </main>;
}
