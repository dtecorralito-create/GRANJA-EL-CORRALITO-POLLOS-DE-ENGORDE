import { contarAvisos, type AvisoContable } from "./herramientas-calculos";

export type Aviso = AvisoContable & { href: string; detalle: string; lote?: string };

export function generarAvisos(datos: {
  hoy: string;
  lotes: { id: string; fechaSacrificio: string; vivos: number }[];
  bajasHoy: { id_lote: string; cantidad: number }[];
  pesajes: { id_lote: string; fecha: string }[];
  tratamientosHoy: { id_lote: string; producto: string; hora?: string | null }[];
  retiros: { id_lote: string; fecha_fin_retiro: string; producto: string }[];
  saldoAlimentoLb: number;
  consumoDiarioLb: number;
  diasMinimoAlimento?: number;
  cobrosPendientes?: { id_lote: string; id_venta: string; saldo: number }[];
}): Aviso[] {
  const avisos: Aviso[] = [];
  const dias = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
  for (const lote of datos.lotes) {
    const faltan = dias(datos.hoy, lote.fechaSacrificio);
    if ([7, 3, 1, 0].includes(faltan)) avisos.push({ id: `sacrificio-${lote.id}`, prioridad: faltan === 0 ? "alta" : "media", titulo: faltan === 0 ? "Hoy es el sacrificio" : "Sacrificio cercano", detalle: faltan === 0 ? "Hoy toca el sacrificio. Recuerda retirar el alimento entre 8 y 12 horas antes; deja agua disponible." : `Faltan ${faltan} días para el sacrificio (${lote.fechaSacrificio}).`, lote: lote.id, href: `/lotes/${encodeURIComponent(lote.id)}/ventas` });
    const ultimo = datos.pesajes.filter((peso) => peso.id_lote === lote.id).map((peso) => peso.fecha).sort().at(-1);
    if (!ultimo || dias(ultimo, datos.hoy) >= 7) avisos.push({ id: `pesaje-${lote.id}`, prioridad: "media", titulo: "Falta pesar esta semana", detalle: ultimo ? "Han pasado 7 días o más desde el último control de peso." : "Este lote aún no tiene control semanal de peso.", lote: lote.id, href: `/lotes/${encodeURIComponent(lote.id)}/control/pesos` });
    const bajas = datos.bajasHoy.find((fila) => fila.id_lote === lote.id)?.cantidad ?? 0;
    const limite = Math.max(3, lote.vivos * 0.005);
    if (bajas > limite) avisos.push({ id: `mortalidad-${lote.id}`, prioridad: "alta", titulo: "Mortalidad alta hoy", detalle: `Hoy se registraron ${bajas} bajas. Revisa ventilación, agua y temperatura.`, lote: lote.id, href: `/lotes/${encodeURIComponent(lote.id)}/control/mortalidad` });
  }
  for (const tratamiento of datos.tratamientosHoy) avisos.push({ id: `tratamiento-${tratamiento.id_lote}-${tratamiento.producto}`, prioridad: "info", titulo: `Tratamiento: ${tratamiento.producto}`, detalle: tratamiento.hora ? `Atención programada para hoy a las ${tratamiento.hora}.` : "Tratamiento registrado para hoy.", lote: tratamiento.id_lote, href: `/lotes/${encodeURIComponent(tratamiento.id_lote)}/control/tratamientos` });
  for (const retiro of datos.retiros.filter((fila) => fila.fecha_fin_retiro >= datos.hoy)) avisos.push({ id: `retiro-${retiro.id_lote}-${retiro.producto}`, prioridad: "alta", titulo: "Retiro sanitario activo", detalle: `Respeta el retiro de ${retiro.producto} hasta ${retiro.fecha_fin_retiro}.`, lote: retiro.id_lote, href: `/lotes/${encodeURIComponent(retiro.id_lote)}/control/tratamientos` });
  if (datos.consumoDiarioLb > 0) {
    const diasStock = datos.saldoAlimentoLb / datos.consumoDiarioLb;
    if (diasStock < 2 * (datos.diasMinimoAlimento ?? 3)) {
      const lote = datos.lotes[0];
      avisos.push({ id: "alimento-bajo", prioridad: diasStock < 3 ? "alta" : "media", titulo: "Alimento por acabarse", detalle: `El saldo de bodega alcanza para aproximadamente ${new Intl.NumberFormat("es-SV", { maximumFractionDigits: 1 }).format(diasStock)} días.`, lote: lote?.id, href: lote ? `/lotes/${encodeURIComponent(lote.id)}/alimento` : "/lotes" });
    }
  }
  for (const cobro of datos.cobrosPendientes ?? []) if (cobro.saldo > 0) avisos.push({ id: `cobro-${cobro.id_venta}`, prioridad: "media", titulo: "Cobro pendiente", detalle: `Hay un saldo por cobrar de $${cobro.saldo.toFixed(2)}.`, lote: cobro.id_lote, href: `/lotes/${encodeURIComponent(cobro.id_lote)}/ventas` });
  const orden = { alta: 0, media: 1, info: 2 };
  return avisos.sort((a, b) => orden[a.prioridad] - orden[b.prioridad] || a.titulo.localeCompare(b.titulo, "es"));
}

export { contarAvisos };
