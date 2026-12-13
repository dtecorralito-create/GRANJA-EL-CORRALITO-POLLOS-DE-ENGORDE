"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/auth";
import { normalizarPeso, resumenPreventa } from "@/lib/preventa";

function campo(formData: FormData, nombre: string) {
  return String(formData.get(nombre) ?? "").trim();
}

export async function agregarPesaje(formData: FormData) {
  const { supabase, user } = await exigirUsuario();
  const idLote = campo(formData, "id_lote");
  const pesoEntrada = Number(campo(formData, "peso"));
  const unidad = campo(formData, "unidad") === "g" ? "g" : "lb";
  const peso = normalizarPeso(pesoEntrada, unidad);
  const idOperacion = campo(formData, "id_operacion");
  if (!idLote || !Number.isFinite(peso) || peso <= 0 || peso >= 30) return { ok: false, error: "GRANJA: Ingresa un peso válido mayor que cero." };
  if (!idOperacion) return { ok: false, error: "GRANJA: Falta el identificador de operación." };

  const { data: lote } = await supabase.from("lotes").select("estado").eq("id_lote", idLote).maybeSingle();
  if (!lote || lote.estado !== "Activo") return { ok: false, error: "GRANJA: El lote no existe o está cerrado." };
  const { data: pendientes, error: errorLectura } = await supabase.from("pesaje_individual").select("id_registro,num_ave,peso_vivo_lb,es_outlier").eq("id_lote", idLote).is("lote_faena", null).order("num_ave");
  if (errorLectura) return { ok: false, error: `GRANJA: ${errorLectura.message}` };
  const lista = pendientes ?? [];
  const siguiente = Math.max(0, ...lista.map((fila) => Number(fila.num_ave))) + 1;
  const resumen = resumenPreventa(lista.map((fila) => ({ peso_lb: Number(fila.peso_vivo_lb), es_outlier: fila.es_outlier })));
  const parametros = await supabase.from("parametros").select("valor").eq("nombre", "OUTLIER_DESV_PCT").maybeSingle();
  const outlier = resumen.nValidos >= 5 && resumen.promedio > 0 && Math.abs(peso - resumen.promedio) / resumen.promedio * 100 > Number(parametros.data?.valor ?? 30);
  const { error } = await supabase.from("pesaje_individual").insert({
    id_lote: idLote,
    fecha_pesaje: new Date().toLocaleDateString("en-CA", { timeZone: "America/El_Salvador" }),
    num_ave: siguiente,
    peso_vivo_lb: peso,
    es_outlier: outlier,
    lote_faena: null,
    id_operacion: idOperacion,
    created_by: user.id,
  });
  if (error) {
    const { data: existente } = await supabase.from("pesaje_individual").select("id_registro").eq("id_operacion", idOperacion).maybeSingle();
    if (existente) return { ok: true, repetido: true };
    return { ok: false, error: `GRANJA: ${error.message}` };
  }
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/control/preventa`);
  return { ok: true, repetido: false };
}

export async function borrarPesaje(formData: FormData) {
  const { supabase } = await exigirUsuario();
  const idLote = campo(formData, "id_lote");
  const { error } = await supabase.from("pesaje_individual").delete().eq("id_lote", idLote).eq("id_registro", campo(formData, "id_registro")).is("lote_faena", null);
  if (error) throw new Error(`GRANJA: ${error.message}`);
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/control/preventa`);
}

// Agrega todas las aves de una lista pegada en un solo paso (todo o nada).
export async function agregarPesajesLista(formData: FormData) {
  const { supabase, user } = await exigirUsuario();
  const idLote = campo(formData, "id_lote");
  const idOperacion = campo(formData, "id_operacion");
  let lista: number[] = [];
  try { lista = JSON.parse(campo(formData, "lista_pesos") || "[]"); } catch { lista = []; }
  lista = Array.isArray(lista) ? lista.map(Number) : [];
  if (!idLote || !idOperacion) return { ok: false, error: "GRANJA: Faltan datos del lote u operación.", agregadas: 0 };
  if (!lista.length || lista.length > 2000 || lista.some((p) => !Number.isFinite(p) || p <= 0 || p >= 30)) return { ok: false, error: "GRANJA: La lista debe tener entre 1 y 2000 pesos válidos (mayores que 0 y menores que 30 lb).", agregadas: 0 };
  const { data: lote } = await supabase.from("lotes").select("estado").eq("id_lote", idLote).maybeSingle();
  if (!lote || lote.estado !== "Activo") return { ok: false, error: "GRANJA: El lote no existe o está cerrado.", agregadas: 0 };
  const { data: pendientes, error: errorLectura } = await supabase.from("pesaje_individual").select("num_ave,peso_vivo_lb,es_outlier").eq("id_lote", idLote).is("lote_faena", null).order("num_ave");
  if (errorLectura) return { ok: false, error: `GRANJA: ${errorLectura.message}`, agregadas: 0 };
  const previos = pendientes ?? [];
  const parametros = await supabase.from("parametros").select("valor").eq("nombre", "OUTLIER_DESV_PCT").maybeSingle();
  const umbral = Number(parametros.data?.valor ?? 30);
  const clasificados = resumenPreventa([...previos.map((f) => ({ peso_lb: Number(f.peso_vivo_lb), es_outlier: f.es_outlier })), ...lista.map((p) => ({ peso_lb: p }))], umbral).clasificados.slice(previos.length);
  const inicio = Math.max(0, ...previos.map((f) => Number(f.num_ave))) + 1;
  const fecha = new Date().toLocaleDateString("en-CA", { timeZone: "America/El_Salvador" });
  const uuid = (texto: string) => { const h = createHash("md5").update(texto).digest("hex"); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`; };
  const filas = lista.map((peso, i) => ({ id_lote: idLote, fecha_pesaje: fecha, num_ave: inicio + i, peso_vivo_lb: Math.round(peso * 10000) / 10000, es_outlier: !!clasificados[i]?.es_outlier, lote_faena: null, id_operacion: uuid(`${idOperacion}:${i}`), created_by: user.id }));
  const { error } = await supabase.from("pesaje_individual").insert(filas);
  if (error) {
    const { data: existente } = await supabase.from("pesaje_individual").select("id_registro").eq("id_operacion", filas[0].id_operacion).maybeSingle();
    if (existente) return { ok: true, repetido: true, agregadas: 0 };
    return { ok: false, error: `GRANJA: ${error.message}`, agregadas: 0 };
  }
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/control/preventa`);
  return { ok: true, repetido: false, agregadas: filas.length };
}
