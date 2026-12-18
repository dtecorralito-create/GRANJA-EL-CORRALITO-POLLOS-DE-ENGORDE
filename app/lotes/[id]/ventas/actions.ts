"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { calcularCobro, type ModoCobro } from "@/lib/venta-cobro";
import { GRAMOS_POR_LIBRA, validarVenta } from "@/lib/ventas";

function valor(formData: FormData, nombre: string): string {
  return String(formData.get(nombre) ?? "").trim();
}

function redirigirError(idLote: string, mensaje: string, idOperacion?: string): never {
  const legible = mensaje.startsWith("GRANJA:") ? mensaje : `GRANJA: ${mensaje}`;
  const operacion = idOperacion ? `&id_operacion=${encodeURIComponent(idOperacion)}` : "";
  redirect(`/lotes/${encodeURIComponent(idLote)}/ventas?error=${encodeURIComponent(legible)}${operacion}`);
}

export async function crearVenta(formData: FormData) {
  const { supabase, perfil } = await exigirUsuario();
  const idLote = valor(formData, "id_lote");
  const aves = Number(valor(formData, "aves"));
  const unidad = valor(formData, "unidad_peso");
  const pesosTexto = formData.getAll("peso_ave").map((valor) => String(valor).trim());
  const pesos = pesosTexto.map(Number).map((valor) => unidad === "g" ? valor / GRAMOS_POR_LIBRA : valor);
  const modoPesos = valor(formData, "modo_peso");
  if (modoPesos === "aves" && (pesos.length !== aves || pesos.some((valor) => !Number.isFinite(valor) || valor <= 0))) {
    redirigirError(idLote, "Ingresa el peso válido de cada ave.", valor(formData, "id_operacion"));
  }
  const pesoTotal = Number(valor(formData, "peso_total"));
  const peso = modoPesos === "aves" ? pesos.reduce((suma, valor) => suma + valor, 0) : unidad === "g" ? pesoTotal / GRAMOS_POR_LIBRA : pesoTotal;
  const { data: parametro } = await supabase.from("parametros").select("valor").eq("nombre", "PRECIO_LB_DEFAULT").maybeSingle();
  // Forma de cobro (admin): por libra, importe total o por pollo. Con importe o por pollo el total es exacto
  // y el precio por libra es el promedio (total ÷ libras).
  const modoCobro = perfil.rol === "admin" ? (valor(formData, "modo_cobro") as ModoCobro) || "libra" : "libra";
  const cobro = calcularCobro(modoCobro, { libras: peso, aves, precioLb: perfil.rol === "admin" ? Number(valor(formData, "precio")) : Number(parametro?.valor ?? 0), importe: Number(valor(formData, "importe_total")), precioPollo: Number(valor(formData, "precio_pollo")) });
  const precio = cobro.precioLb;
  const errorValidacion = validarVenta(aves, peso, precio);
  if (errorValidacion) redirigirError(idLote, errorValidacion, valor(formData, "id_operacion"));
  const tipoProducto = valor(formData, "tipo_producto") === "Procesado" ? "Procesado" : "Vivo";
  // Cargo de envío (solo admin): se suma al total; el precio por libra del pollo no cambia.
  const envio = perfil.rol === "admin" ? Math.round((Number(valor(formData, "envio").replace(",", ".")) || 0) * 100) / 100 : 0;
  if (envio < 0 || envio > 10000) redirigirError(idLote, "El envío debe ser un monto válido.", valor(formData, "id_operacion"));
  // Pesaje preventa escrito dentro de la venta (lista de pesos vivos en lb).
  let preventa: number[] = [];
  try { preventa = JSON.parse(valor(formData, "preventa_lista") || "[]"); } catch { preventa = []; }
  preventa = Array.isArray(preventa) ? preventa.map(Number) : [];
  if (preventa.some((p) => !Number.isFinite(p) || p <= 0 || p >= 30)) redirigirError(idLote, "Cada peso del pesaje preventa debe ser mayor que 0 y menor que 30 lb.", valor(formData, "id_operacion"));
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
    p_pesos: modoPesos === "aves" ? pesos : null,
    p_importe_total: cobro.importeExacto,
    p_tipo: tipoProducto,
    p_preventa: preventa.length ? preventa : null,
    p_envio: envio,
  } as never);
  if (error) redirigirError(idLote, error.message, valor(formData, "id_operacion"));
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/ventas`);
  if ((data as { repetido?: boolean } | null)?.repetido) redirect(`/lotes/${encodeURIComponent(idLote)}/ventas?mensaje=${encodeURIComponent("Ya estaba registrado")}`);
  const resultado = data as { ingreso_usd?: number; peso_vivo_real?: boolean; merma_lb?: number | null; merma_pct?: number | null; rendimiento_pct?: number | null } | null;
  const confirmacion = perfil.rol === "admin" ? `Venta guardada: ${Number(resultado?.ingreso_usd ?? 0).toFixed(2)} USD · Estado: Progreso · ${tipoProducto === "Vivo" ? "Pollo vivo" : "Procesado"}${preventa.length ? ` · Preventa ${preventa.length} aves` : ""}${tipoProducto === "Vivo" ? "" : resultado?.peso_vivo_real ? ` · Merma ${Number(resultado.merma_lb ?? 0).toFixed(2)} lb (${Number(resultado.merma_pct ?? 0).toFixed(1)}%) · Rendimiento ${Number(resultado.rendimiento_pct ?? 0).toFixed(1)}%` : " · Sin pesaje preventa; merma no calculada"}` : "Venta guardada · Estado: Progreso";
  redirect(`/lotes/${encodeURIComponent(idLote)}/ventas?mensaje=${encodeURIComponent(confirmacion)}`);
}

export async function autorizarVenta(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const idLote = valor(formData, "id_lote");
  const { data, error } = await supabase.rpc("autorizar_venta", { p_id_venta: valor(formData, "id_venta"), p_id_operacion: valor(formData, "id_operacion") });
  if (error) redirigirError(idLote, error.message, valor(formData, "id_operacion"));
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/ventas`);
  if ((data as { repetido?: boolean } | null)?.repetido) redirect(`/lotes/${encodeURIComponent(idLote)}/ventas?mensaje=${encodeURIComponent("Ya estaba registrado")}`);
}

export async function autorizarVentas(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const idLote = valor(formData, "id_lote");
  const idOperacion = valor(formData, "id_operacion");
  let ids: string[] = [];
  try { ids = JSON.parse(valor(formData, "ids")) as string[]; } catch { redirigirError(idLote, "La selección de ventas no es válida.", idOperacion); }
  if (!ids.length || ids.some((id) => typeof id !== "string")) redirigirError(idLote, "Selecciona al menos una venta.", idOperacion);
  const { data, error } = await supabase.rpc("autorizar_ventas", { p_ids: ids, p_id_operacion: idOperacion });
  if (error) redirigirError(idLote, error.message, idOperacion);
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/ventas`);
  const resultado = data as { repetido?: boolean; ingreso_usd?: number; vivas_restantes?: number } | null;
  if (resultado?.repetido) redirect(`/lotes/${encodeURIComponent(idLote)}/ventas?mensaje=${encodeURIComponent("Ya estaba registrado")}`);
  redirect(`/lotes/${encodeURIComponent(idLote)}/ventas?mensaje=${encodeURIComponent(`Autorizadas: ${Number(resultado?.ingreso_usd ?? 0).toFixed(2)} USD · Vivas restantes: ${resultado?.vivas_restantes ?? "—"}`)}`);
}

export async function anularVenta(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const idLote = valor(formData, "id_lote");
  const { error } = await supabase.rpc("anular_venta", { p_id_venta: valor(formData, "id_venta"), p_motivo: valor(formData, "motivo") });
  if (error) redirigirError(idLote, error.message, valor(formData, "id_operacion"));
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/ventas`);
}

// Anula la venta y abre el formulario con sus datos para registrarla de nuevo corregida.
export async function anularYCorregir(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const idLote = valor(formData, "id_lote");
  const idVenta = valor(formData, "id_venta");
  const motivo = valor(formData, "motivo") || "Corrección de datos";
  const { error } = await supabase.rpc("anular_venta", { p_id_venta: idVenta, p_motivo: `Corrección: ${motivo}` });
  if (error) redirigirError(idLote, error.message, valor(formData, "id_operacion"));
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/ventas`);
  redirect(`/lotes/${encodeURIComponent(idLote)}/ventas?nueva=1&copia=${encodeURIComponent(idVenta)}`);
}

export async function registrarCobro(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const idLote = valor(formData, "id_lote");
  const { data, error } = await supabase.rpc("registrar_cobro", { p_id_venta: valor(formData, "id_venta"), p_monto: Number(valor(formData, "monto")), p_fecha: valor(formData, "fecha"), p_forma: valor(formData, "forma_pago"), p_id_operacion: valor(formData, "id_operacion") });
  if (error) redirigirError(idLote, error.message);
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/ventas`);
  if ((data as { repetido?: boolean } | null)?.repetido) redirect(`/lotes/${encodeURIComponent(idLote)}/ventas?mensaje=${encodeURIComponent("Ya estaba registrado")}`);
}

export async function cambiarEntrega(formData: FormData) {
  const { supabase, user, perfil } = await exigirUsuario();
  const idLote = valor(formData, "id_lote");
  let query = supabase.from("ventas").update({ entregado: true }).eq("id_venta", valor(formData, "id_venta")).neq("estado_venta", "Anulada");
  if (perfil.rol !== "admin") query = query.eq("created_by", user.id);
  const { error } = await query;
  if (error) redirigirError(idLote, error.message);
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/ventas`);
}

export async function borrarVenta(formData: FormData) {
  const { supabase } = await exigirUsuario("admin");
  const idLote = valor(formData, "id_lote");
  const { error } = await supabase.from("ventas").delete().eq("id_venta", valor(formData, "id_venta")).eq("estado_venta", "Progreso");
  if (error) redirigirError(idLote, error.message);
  revalidatePath(`/lotes/${encodeURIComponent(idLote)}/ventas`);
}
