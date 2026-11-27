"use server";

import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/auth";
import { VALORES_PREDETERMINADOS, validarParametros, type ValorParametro } from "@/lib/parametros-reglas";

export async function guardarParametros(entradas: ValorParametro[]) {
  const { supabase } = await exigirUsuario("admin");
  const errores = validarParametros(entradas);
  if (errores.length) return { ok: false, mensaje: errores.join(" ") };
  const nombres = Object.keys(VALORES_PREDETERMINADOS);
  if (entradas.length !== nombres.length || nombres.some((nombre) => !entradas.some((fila) => fila.nombre === nombre))) {
    return { ok: false, mensaje: "La lista de parámetros está incompleta o contiene claves desconocidas." };
  }
  for (const fila of entradas) {
    const { error } = await supabase.from("parametros").update({ valor: fila.valor }).eq("nombre", fila.nombre);
    if (error) return { ok: false, mensaje: "No se pudieron guardar los parámetros. Revisa tu conexión y permisos." };
  }
  revalidatePath("/parametros");
  return { ok: true, mensaje: "Parámetros guardados." };
}

export async function restaurarParametro(nombre: string) {
  const { supabase } = await exigirUsuario("admin");
  const valor = VALORES_PREDETERMINADOS[nombre];
  if (valor === undefined) return { ok: false, mensaje: "El parámetro no tiene un valor predeterminado." };
  const { error } = await supabase.from("parametros").update({ valor }).eq("nombre", nombre);
  if (error) return { ok: false, mensaje: "No se pudo restaurar el valor del parámetro." };
  revalidatePath("/parametros");
  return { ok: true, mensaje: `${nombre} restaurado al valor ${valor}.` };
}
