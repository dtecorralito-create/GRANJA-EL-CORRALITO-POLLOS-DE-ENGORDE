"use server";

import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const motivos = ["Problemas respiratorios", "Diarrea / digestivo", "Calor", "Frío", "Amontonamiento / asfixia", "Aplastamiento", "Deshidratación", "Desnutrición", "Problema de patas", "Infarto / ascitis", "Malformación", "Accidente", "Depredador", "Otra causa"];
function ir(id: string, query: string) { redirect(`/lotes/${encodeURIComponent(id)}/control/mortalidad?${query}`); }

export async function registrarBajas(form: FormData) {
  const { supabase } = await exigirUsuario();
  const id = String(form.get("id_lote") ?? "");
  const idOperacion = String(form.get("id_operacion") ?? "");
  const cantidad = Number(form.get("cantidad"));
  const fecha = String(form.get("fecha") ?? "");
  const motivo = String(form.get("motivo") ?? "");
  if (!Number.isInteger(cantidad) || cantidad < 1 || fecha > hoyGranja() || !motivos.includes(motivo)) ir(id, `error=${encodeURIComponent("Cantidad, fecha o motivo inválido.")}&id_operacion=${encodeURIComponent(idOperacion)}`);
  const pesosRaw = Array.from({ length: cantidad }, (_, i) => String(form.get(`peso_${i}`) ?? "").trim());
  const ingresados = pesosRaw.filter(Boolean);
  if (ingresados.length && ingresados.length !== cantidad) ir(id, `error=${encodeURIComponent("Completa el peso de cada ave o deja todos los pesos vacíos.")}&id_operacion=${encodeURIComponent(idOperacion)}`);
  const factor = form.get("unidad") === "g" ? 453.59237 : 1;
  const pesos = ingresados.length ? ingresados.map((v) => Number(v) / factor) : null;
  if (pesos?.some((v) => !Number.isFinite(v) || v <= 0 || v >= 30)) ir(id, `error=${encodeURIComponent("Cada peso debe ser mayor que 0 y menor que 30 lb.")}&id_operacion=${encodeURIComponent(idOperacion)}`);
  const { data, error } = await supabase.rpc("registrar_bajas", { p_id_lote: id, p_fecha: fecha, p_cantidad: cantidad, p_motivo: motivo, p_pesos: pesos, p_obs: String(form.get("obs") ?? "").trim() || null, p_id_operacion: idOperacion });
  if (error) ir(id, `error=${encodeURIComponent(error.message.replace(/^.*GRANJA:/, "GRANJA:"))}&id_operacion=${encodeURIComponent(idOperacion)}`);
  revalidatePath(`/lotes/${encodeURIComponent(id)}/control/mortalidad`);
  ir(id, `guardado=${data?.repetido ? "repetido" : "ok"}`);
}

export async function borrarBaja(form: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const id = String(form.get("id_lote") ?? "");
  const { error } = await supabase.from("bajas").delete().eq("id_baja", String(form.get("id_baja") ?? ""));
  if (error) ir(id, `error=${encodeURIComponent(error.message)}`);
  revalidatePath(`/lotes/${encodeURIComponent(id)}/control/mortalidad`);
  ir(id, "guardado=borrada");
}
