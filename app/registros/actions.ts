"use server";

import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/auth";

const tablas: Record<string, { tabla: string; columna: string }> = {
  diario: { tabla: "registro_diario", columna: "id_registro" },
  baja: { tabla: "bajas", columna: "id_baja" },
  peso: { tabla: "control_peso", columna: "id_control" },
  preventa: { tabla: "pesaje_individual", columna: "id_registro" },
  venta: { tabla: "ventas", columna: "id_venta" },
  cobro: { tabla: "pagos_venta", columna: "id_pago" },
  compra: { tabla: "compras_alimento", columna: "id_compra" },
  entrega: { tabla: "entregas_alimento", columna: "id_entrega" },
  gasto: { tabla: "gastos_lote", columna: "id_gasto" },
  sanidad: { tabla: "sanidad", columna: "id" },
};

export async function borrarRegistro(tipo: string, id: string) {
  const { supabase } = await exigirUsuario("admin");
  const destino = tablas[tipo];
  if (!destino || !id || id.length > 200) return { error: "GRANJA: Tipo o identificador de registro inválido." };
  if (tipo === "venta") {
    const { data: venta, error: errorVenta } = await supabase.from("ventas").select("estado_venta").eq("id_venta", id).maybeSingle();
    if (errorVenta) return { error: `GRANJA: No se pudo verificar la venta. ${errorVenta.message}` };
    if (venta?.estado_venta === "Autorizada") return { error: "GRANJA: Esta venta ya está autorizada. Usa Anular para devolver las aves y conservar el historial." };
  }
  const { error } = await supabase.from(destino.tabla as never).delete().eq(destino.columna, id);
  if (error) {
    const mensaje = error.message;
    if (/compra|saldo|negativo/i.test(mensaje)) return { error: `GRANJA: No se puede borrar esta compra porque dejaría el saldo de bodega negativo. ${mensaje}` };
    return { error: mensaje.startsWith("GRANJA:") ? mensaje : `GRANJA: No se pudo borrar el registro. ${mensaje}` };
  }
  revalidatePath("/registros");
  revalidatePath(`/registros/${tipo}/${encodeURIComponent(id)}`);
  return { ok: true };
}
