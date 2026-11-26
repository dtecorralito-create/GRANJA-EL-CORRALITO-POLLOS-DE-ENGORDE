import { etapas, tarjetaLote } from "@/lib/lotes";
import type { Lote } from "@/lib/lotes";
import Link from "next/link";

export function TarjetaLote({
  lote,
  hoy,
  grande = false,
}: {
  lote: Lote;
  hoy: string;
  grande?: boolean;
}) {
  const t = tarjetaLote(lote, hoy);
  const tramos = etapas(t.diasObjetivo);
  const colores = ["#60a5fa", "#34d399", "#fbbf24", "#fb7185"];
  return (
    <section className="tarjeta">
      <h2>
        <Link href={`/lotes/${encodeURIComponent(lote.id_lote)}`}>
          {lote.id_lote}
        </Link>
      </h2>
      <p>
        {lote.genetica} · {lote.estado}
      </p>
      <strong>
        Día {t.dia} de {t.diasObjetivo} · {t.etapa}
      </strong>
      <div
        aria-label={`Avance por etapas: ${t.porcentajeAvance.toFixed(0)} por ciento`}
        role="img"
        style={{ display: "flex", height: 18, marginTop: 8 }}
      >
        {tramos.map((x, i) => (
          <span
            key={x.etapa}
            title={x.etapa}
            style={{
              width: `${((x.hasta - x.desde + 1) / t.diasObjetivo) * 100}%`,
              background: colores[i],
            }}
          />
        ))}
      </div>
      <p>
        Faltan {t.faltan} días · Vivas {t.avesVivas} de {t.avesIniciales} ·
        Bajas {t.bajas}
      </p>
      <p>
        Sacrificio:{" "}
        {new Date(`${t.fechaSacrificio}T00:00:00`).toLocaleDateString("es-SV")}
      </p>
      {t.siguienteEtapa && (
        <p>
          Pasa a {t.siguienteEtapa.etapa} en {t.siguienteEtapa.enDias} días
        </p>
      )}
      {grande && (
        <p>
          Ingreso: {lote.fecha_ingreso} · Galpón: {lote.galpon || "Sin asignar"}
        </p>
      )}
    </section>
  );
}
