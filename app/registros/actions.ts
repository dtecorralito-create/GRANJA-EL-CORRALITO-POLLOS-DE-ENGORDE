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

type Supabase = Awaited<ReturnType<typeof exigirUsuario>>["supabase"];

async function borrarUno(supabase: Supabase, tipo: string, id: string): Promise<string | null> {
  const destino = tablas[tipo];
  if (!destino || !id || id.length > 200) return "GRANJA: Tipo o identificador de registro inválido.";
  if (tipo === "venta") {
    const { data: venta, error: errorVenta } = await supabase.from("ventas").select("estado_venta").eq("id_venta", id).maybeSingle();
    if (errorVenta) return `GRANJA: No se pudo verificar la venta. ${errorVenta.message}`;
    if (venta?.estado_venta === "Autorizada") return "GRANJA: Esta venta ya está autorizada. Usa Anular para devolver las aves y conservar el historial.";
  }
  const { error } = await supabase.from(destino.tabla as never).delete().eq(destino.columna, id);
  if (error) {
    const mensaje = error.message;
    if (/compra|saldo|negativo/i.test(mensaje)) return `GRANJA: No se puede borrar esta compra porque dejaría el saldo de bodega negativo. ${mensaje}`;
    return mensaje.startsWith("GRANJA:") ? mensaje : `GRANJA: No se pudo borrar el registro. ${mensaje}`;
  }
  // El registro diario descuenta alimento de bodega con una entrega propia: se borra con él
  // para que el alimento vuelva al saldo.
  if (tipo === "diario") {
    await supabase.from("entregas_alimento").delete().eq("obs", `Entrega desde registro diario ${id}`);
  }
  return null;
}

// Borra un registro. No se vuelve a cargar su pantalla de detalle (ya no existe):
// el cliente regresa a la lista.
export async function borrarRegistro(tipo: string, id: string) {
  const { supabase } = await exigirUsuario("admin");
  const error = await borrarUno(supabase, tipo, id);
  if (error) return { error };
  revalidatePath("/registros");
  return { ok: true };
}

// Borra varios registros seleccionados. Sigue con los demás aunque alguno falle.
export async function borrarRegistros(items: { tipo: string; id: string }[]) {
  const { supabase } = await exigirUsuario("admin");
  if (!Array.isArray(items) || items.length === 0 || items.length > 500) return { borrados: 0, errores: ["GRANJA: Selecciona entre 1 y 500 registros."] };
  // Primero los diarios (arrastran su entrega) y al final las compras (dependen del saldo).
  const orden = (t: string) => (t === "diario" ? 0 : t === "compra" ? 2 : 1);
  const lista = [...items].sort((a, b) => orden(a.tipo) - orden(b.tipo));
  let borrados = 0;
  const errores: string[] = [];
  for (const item of lista) {
    const error = await borrarUno(supabase, String(item.tipo), String(item.id));
    if (error) errores.push(error);
    else borrados += 1;
  }
  revalidatePath("/registros");
  return { borrados, errores: [...new Set(errores)] };
}
