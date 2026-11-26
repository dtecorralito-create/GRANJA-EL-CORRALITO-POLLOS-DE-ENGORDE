"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { GRAMOS_POR_LIBRA, validarVenta } from "@/lib/ventas";

function valor(formData: FormData, nombre: string): string {
  return String(formData.get(nombre) ?? "").trim();
}

export async function crearVenta(formData: FormData) {
  const { supabase, perfil } = await exigirUsuario();
  const idLote = valor(formData, "id_lote");
  const aves = Number(valor(formData, "aves"));
  const pesosTexto = formData.getAll("pesos").map((v) => String(v).trim()).filter(Boolean);
  const pesos = pesosTexto.map(Number);
  const unidad = valor(formData, "unidad_peso");
  const pesoTotal = Number(valor(formData, "peso_total"));
  if (pesosTexto.length && (pesos.length !== aves || pesos.some((n) => !Number.isFinite(n) || n <= 0 || n >= 30))) redirect(`/lotes/${encodeURIComponent(idLote)}/ventas?error=${encodeURIComponent("Ingresa un peso válido, mayor que 0 y menor que 30 lb, por cada ave.")}&id_operacion=${encodeURIComponent(valor(formData, "id_operacion"))}`);
  const peso = pesos.length ? pesos.reduce((a, n) => a + n, 0) : unidad === "g" ? pesoTotal / GRAMOS_POR_LIBRA : pesoTotal;
  const { data: parametro } = await supabase.from("parametros").select("valor").eq("nombre", "PRECIO_LB_DEFAULT").maybeSingle();
  const precio = perfil.rol === "admin" ? Number(valor(formData, "precio")) : Number(parametro?.valor ?? 0);
  const errorValidacion = validarVenta(aves, peso, precio);
  if (errorValidacion) redirect(`/lotes/${encodeURIComponent(idLote)}/ventas?error=${encodeURIComponent(errorValidacion)}&id_operacion=${encodeURIComponent(valor(formData, "id_operacion"))}`);
  const idVenta = `V-${crypto.randomUUID()}`;
  const { data, error } = await supabase.rpc("crear_venta", {
    p_id_venta: idVenta,
    p_id_lote: idLote,
    p_fecha: valor(formData, "fecha"),
    p_aves: aves,
    p_peso: peso,
    p_precio: precio,
    p_forma: valor(formData, "forma_pago"),
    p_cliente: valor(formData, "cliente") || "Consumidor final",
    p_id_operacion: valor(formData, "id_operacion"),
    p_telefono: valor(formData, "telefono") || null,
    p_lugar_entrega: valor(formData, "lugar") || null,
    p_obs: valor(formData, "obs") || null,
    p_entregado: valor(formData, "entregado") === "si",
    p_pesos: pesos.length ? pesos : null,
  } as never);
  if (error) redirect(`/lotes/${encodeURIComponent(idLote)}/ventas?error=${encodeURIComponent(error.message)}&id_operacion=${encodeURIComponent(valor(formData, "id_operacion"))}`);
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/ventas`);
  if ((data as { repetido?: boolean } | null)?.repetido) redirect(`/lotes/${encodeURIComponent(idLote)}/ventas?mensaje=${encodeURIComponent("Ya estaba registrado")}`);
}

export async function autorizarVenta(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const { data, error } = await supabase.rpc("autorizar_venta", { p_id_venta: valor(formData, "id_venta"), p_id_operacion: valor(formData, "id_operacion") });
  if (error) throw new Error(error.message);
  revalidatePath(`/lotes/${encodeURIComponent(valor(formData, "id_lote"))}/ventas`);
  if ((data as { repetido?: boolean } | null)?.repetido) redirect(`/lotes/${encodeURIComponent(valor(formData, "id_lote"))}/ventas?mensaje=${encodeURIComponent("Ya estaba registrado")}`);
}

export async function anularVenta(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const { error } = await supabase.rpc("anular_venta", { p_id_venta: valor(formData, "id_venta"), p_motivo: valor(formData, "motivo") });
  if (error) throw new Error(error.message);
  revalidatePath(`/lotes/${encodeURIComponent(valor(formData, "id_lote"))}/ventas`);
}

export async function registrarCobro(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const { data, error } = await supabase.rpc("registrar_cobro", { p_id_venta: valor(formData, "id_venta"), p_monto: Number(valor(formData, "monto")), p_fecha: valor(formData, "fecha"), p_forma: valor(formData, "forma_pago"), p_id_operacion: valor(formData, "id_operacion") });
  if (error) throw new Error(error.message);
  revalidatePath(`/lotes/${encodeURIComponent(valor(formData, "id_lote"))}/ventas`);
  if ((data as { repetido?: boolean } | null)?.repetido) redirect(`/lotes/${encodeURIComponent(valor(formData, "id_lote"))}/ventas?mensaje=${encodeURIComponent("Ya estaba registrado")}`);
}

export async function cambiarEntrega(formData: FormData) {
  const { supabase, user, perfil } = await exigirUsuario();
  const idLote = valor(formData, "id_lote");
  let query = supabase.from("ventas").update({ entregado: true }).eq("id_venta", valor(formData, "id_venta")).eq("estado_venta", "Progreso");
  if (perfil.rol !== "admin") query = query.eq("created_by", user.id);
  const { error } = await query;
  if (error) throw new Error(error.message);
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/ventas`);
}

export async function borrarVenta(formData: FormData) {
  const { supabase, user, perfil } = await exigirUsuario();
  const idLote = valor(formData, "id_lote");
  let query = supabase.from("ventas").delete().eq("id_venta", valor(formData, "id_venta")).eq("estado_venta", "Progreso");
  if (perfil.rol !== "admin") query = query.eq("created_by", user.id);
  const { error } = await query;
  if (error) throw new Error(error.message);
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/ventas`);
}
