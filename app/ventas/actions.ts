"use server";

import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/auth";

export type DatosCuadre = { idLote: string; aves: number | null; dinero: number | null; vioAves: number; vioDinero: number | null; obs: string; idOperacion: string };

export async function guardarCuadre(d: DatosCuadre): Promise<{ ok: boolean; mensaje: string }> {
  const { supabase } = await exigirUsuario();
  const { error } = await supabase.rpc("registrar_cuadre", { p_id_lote: d.idLote, p_aves: d.aves, p_dinero: d.dinero, p_vio_aves: d.vioAves, p_vio_dinero: d.vioDinero, p_obs: d.obs, p_id_operacion: d.idOperacion });
  // También al fallar: si los datos cambiaron, la pantalla debe mostrar los nuevos.
  revalidatePath("/ventas");
  revalidatePath(`/lotes/${encodeURIComponent(d.idLote)}/ventas`);
  if (error) return { ok: false, mensaje: error.message.startsWith("GRANJA: ") ? `${error.message.slice(8)}.` : "No se pudo guardar el cuadre. Revisa tu conexión." };
  return { ok: true, mensaje: "Cuadre guardado." };
}
