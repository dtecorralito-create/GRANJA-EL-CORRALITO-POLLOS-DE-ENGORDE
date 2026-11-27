import { etapas, tarjetaLote } from "@/lib/lotes";
import type { Lote } from "@/lib/lotes";
import { BarraProgresoEtapas } from "@/components/ui";
import Link from "next/link";

export function TarjetaLote({ lote, hoy, grande = false, ocultarCodigo = false, conteos = { bajas: 0, vendidas: 0 }, parametros }: { lote: Lote; hoy: string; grande?: boolean; ocultarCodigo?: boolean; conteos?: { bajas: number; vendidas: number }; parametros?: { preinicialHasta?: number; inicialHasta?: number; diasFinalizador?: number; diasObjetivoDefault?: number } }) {
  const t = tarjetaLote(lote, hoy, conteos, parametros);
  return <article className={`tarjeta tarjeta-lote${ocultarCodigo ? " sin-codigo" : ""}`}>
    <div className="encabezado-pagina"><div><h2><Link href={`/lotes/${encodeURIComponent(lote.id_lote)}`}>{lote.id_lote}</Link></h2><p>{lote.genetica}</p></div><span className="estado-etiqueta">● {lote.estado}</span></div>
    <div><strong className="kpi-grande">Día {t.dia} de {t.diasObjetivo}</strong><p>Etapa: {t.etapa} · faltan {t.faltan} días</p></div>
    <BarraProgresoEtapas tramos={etapas(t.diasObjetivo, parametros)} dia={t.dia} diasObjetivo={t.diasObjetivo} />
    <div className="datos-lote"><div className="dato-lote"><span>Aves vivas / iniciales</span><strong>{t.avesVivas.toLocaleString("es-EC")} / {t.avesIniciales.toLocaleString("es-EC")}</strong></div><div className="dato-lote"><span>Bajas</span><strong>{t.bajas.toLocaleString("es-EC")}</strong></div></div>
    <p>{t.siguienteEtapa ? `Pasa a ${t.siguienteEtapa.etapa} en ${t.siguienteEtapa.enDias} días` : "Etapa final"}</p>
    <p>Sacrificio estimado: {new Date(`${t.fechaSacrificio}T00:00:00`).toLocaleDateString("es-EC")}</p>
    {grande && <div className="datos-lote"><div className="dato-lote"><span>Ingreso</span><strong>{new Date(`${lote.fecha_ingreso}T00:00:00`).toLocaleDateString("es-EC")}</strong></div><div className="dato-lote"><span>Galpón</span><strong>{lote.galpon || "Sin asignar"}</strong></div></div>}
    <Link className="boton boton-primario boton-ancho" href={`/lotes/${encodeURIComponent(lote.id_lote)}`}>Abrir lote</Link>
  </article>;
}
