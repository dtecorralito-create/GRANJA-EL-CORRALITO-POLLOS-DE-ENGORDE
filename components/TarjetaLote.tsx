import { costoPollitoPorAve, etapas, tarjetaLote } from "@/lib/lotes";
import type { Lote } from "@/lib/lotes";
import { BarraProgresoEtapas } from "@/components/ui";
import Link from "next/link";

export function TarjetaLote({ lote, hoy, grande = false, ocultarCodigo = false, conteos = { bajas: 0, vendidas: 0 }, parametros, alimentacion }: { lote: Lote; hoy: string; grande?: boolean; ocultarCodigo?: boolean; conteos?: { bajas: number; vendidas: number }; parametros?: { preinicialHasta?: number; inicialHasta?: number; diasFinalizador?: number; diasObjetivoDefault?: number }; alimentacion?: { consumoHoyLbAve: number | null; pesoHoyLb: number | null; pesoSacrificioLb: number | null } }) {
  const t = tarjetaLote(lote, hoy, conteos, parametros);
  return <article className={`tarjeta tarjeta-lote${ocultarCodigo ? " sin-codigo" : ""}`}>
    <div className="encabezado-pagina"><div><h2><Link href={`/lotes/${encodeURIComponent(lote.id_lote)}`}>{lote.id_lote}</Link></h2><p>{lote.genetica}</p></div><span className="estado-etiqueta">● {lote.estado}</span></div>
    <div><strong className="kpi-grande">Día {t.dia} de {t.diasObjetivo}</strong><p>Etapa: {t.etapa} · faltan {t.faltan} días</p></div>
    <BarraProgresoEtapas tramos={etapas(t.diasObjetivo, parametros)} dia={t.dia} diasObjetivo={t.diasObjetivo} />
    <div className="datos-lote"><div className="dato-lote"><span>Aves vivas / iniciales</span><strong>{t.avesVivas.toLocaleString("es-EC")} / {t.avesIniciales.toLocaleString("es-EC")}</strong></div><div className="dato-lote"><span>Bajas</span><strong>{t.bajas.toLocaleString("es-EC")}</strong></div></div>
    <p>{t.siguienteEtapa ? `Pasa a ${t.siguienteEtapa.etapa} en ${t.siguienteEtapa.enDias} días` : "Etapa final"}</p>
    <p>Sacrificio estimado: {new Date(`${t.fechaSacrificio}T00:00:00`).toLocaleDateString("es-EC")}</p>
    <p>{t.dia === t.diasObjetivo ? "Día de sacrificio: hoy" : t.dia > t.diasObjetivo ? `Pasado ${t.dia - t.diasObjetivo} días` : `Faltan ${t.diasObjetivo - t.dia} días para cerrar el lote`}</p>
    {alimentacion && <div className="datos-lote"><div className="dato-lote"><span>Comida de hoy</span><strong className="tabular-nums">{alimentacion.consumoHoyLbAve == null ? "Sin curva" : `${(alimentacion.consumoHoyLbAve * t.avesVivas).toFixed(2)} lb`}</strong></div><div className="dato-lote"><span>Peso esperado hoy</span><strong className="tabular-nums">{alimentacion.pesoHoyLb == null ? "Sin curva" : `${alimentacion.pesoHoyLb.toFixed(2)} lb · ${Math.round(alimentacion.pesoHoyLb * 453.59237)} g`}</strong></div><div className="dato-lote"><span>Peso esperado por ave al sacrificio</span><strong className="tabular-nums">{alimentacion.pesoSacrificioLb == null ? "Sin curva" : `${alimentacion.pesoSacrificioLb.toFixed(2)} lb · ${Math.round(alimentacion.pesoSacrificioLb * 453.59237)} g`}</strong></div><div className="dato-lote"><span>Libras esperadas al sacrificio</span><strong className="tabular-nums">{alimentacion.pesoSacrificioLb == null ? "Sin curva" : `${(alimentacion.pesoSacrificioLb * t.avesVivas).toFixed(2)} lb`}</strong></div></div>}
    {lote.costo_pollito_total != null && <div className="dato-lote"><span>Costo por pollito</span><strong className="tabular-nums">${costoPollitoPorAve(Number(lote.costo_pollito_total), lote.aves_iniciales).toFixed(2)}</strong></div>}
    {grande && <div className="datos-lote"><div className="dato-lote"><span>Ingreso</span><strong>{new Date(`${lote.fecha_ingreso}T00:00:00`).toLocaleDateString("es-EC")}</strong></div><div className="dato-lote"><span>Galpón</span><strong>{lote.galpon || "Sin asignar"}</strong></div></div>}
    <Link className="boton boton-primario boton-ancho" href={`/lotes/${encodeURIComponent(lote.id_lote)}`}>Abrir lote</Link>
  </article>;
}
