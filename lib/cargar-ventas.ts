import type { crearClienteServidor } from "@/lib/supabase/server";
import type { VentaLista } from "@/components/venta/lista-ventas";
import type { FilaCuadre } from "@/lib/cuadre";
import type { VentaFiltrable } from "@/lib/ventas-lista";

type Cliente = Awaited<ReturnType<typeof crearClienteServidor>>;
export type VentaFila = VentaFiltrable & Record<string, unknown> & { id_venta: string; fecha: string };

const TANDA = 1000;

// Todas las ventas, por tandas: la base entrega como máximo 1000 filas por consulta.
export async function cargarVentas(supabase: Cliente, admin: boolean, idLote?: string): Promise<{ ventas: VentaFila[]; fallo: boolean }> {
  const ventas: VentaFila[] = [];
  for (let desde = 0; ; desde += TANDA) {
    let consulta = supabase.from(admin ? "v_ventas_admin" : "v_ventas_op").select("*");
    if (idLote) consulta = consulta.eq("id_lote", idLote);
    const { data, error } = await consulta.order("fecha", { ascending: false }).order("created_at", { ascending: false }).order("id_venta").range(desde, desde + TANDA - 1);
    if (error) return { ventas, fallo: true };
    ventas.push(...((data ?? []) as VentaFila[]));
    if ((data ?? []).length < TANDA) return { ventas, fallo: false };
  }
}

// Agrega los pagos a las ventas que se van a mostrar. Solo el administrador los consulta.
export async function prepararLista(supabase: Cliente, admin: boolean, ventas: VentaFila[]): Promise<{ filas: VentaLista[]; fallo: boolean }> {
  const pagos: { id_venta: string; monto: number; fecha: string; forma_pago: string }[] = [];
  let fallo = false;
  if (admin) {
    const ids = ventas.map((v) => v.id_venta);
    const grupos = Array.from({ length: Math.ceil(ids.length / 100) }, (_, i) => ids.slice(i * 100, i * 100 + 100));
    for (const r of await Promise.all(grupos.map((g) => supabase.from("pagos_venta").select("id_venta,monto,fecha,forma_pago").in("id_venta", g)))) {
      if (r.error) fallo = true;
      pagos.push(...((r.data ?? []) as typeof pagos));
    }
  }
  const filas = ventas.map((v) => {
    const anulada = v.estado_venta === "Anulada", saldo = anulada ? 0 : Number(v.saldo_usd ?? 0);
    return { ...v, saldo: admin ? saldo : null, pago: !admin ? null : anulada ? "—" : saldo > 0 ? "Debe" : "Pagada", pagos: pagos.filter((p) => p.id_venta === v.id_venta).map((p) => ({ monto: Number(p.monto), fecha: p.fecha, forma_pago: p.forma_pago })) } as unknown as VentaLista;
  });
  return { filas, fallo };
}

// Últimos conteos de cada lote, del más nuevo al más viejo. La vista solo entrega "Aves" al operario.
export async function cargarCuadres(supabase: Cliente, ids: string[]): Promise<{ cuadres: FilaCuadre[]; fallo: boolean }> {
  const respuestas = await Promise.all(ids.map((id) => supabase.from("v_cuadres").select("*").eq("id_lote", id).order("created_at", { ascending: false }).order("parte").limit(20)));
  return { cuadres: respuestas.flatMap((r) => (r.data ?? []) as FilaCuadre[]), fallo: respuestas.some((r) => r.error) };
}
