"use client";

import { useMemo, useState } from "react";
import { Aviso, Campo, CampoNumero, Semaforo, Tarjeta } from "@/components/ui";
import { PieFormulario, SelectorBotones, UNIDADES_PESO } from "@/components/ui/formulario";
import { calcularControl, calcularIndicadoresControl, pesoDeCurva, type PuntoCurva } from "@/lib/peso-control";
import { guardarControlPeso } from "@/app/lotes/[id]/control/pesos/actions";
import GraficaPeso from "@/app/lotes/[id]/resumen/GraficaPeso";

type Props = {
  idLote: string;
  fechaHoy: string;
  idControl: string;
  error?: string;
  curva: PuntoCurva[];
  genetica: string;
  ingreso: string;
  pesoInicial: number;
  edadIngreso: number;
  verde: number;
  rojo: number;
  objetivo: number;
  controles: {
    id_control: string;
    fecha: string;
    edad_dias: number | null;
    aves_muestra: number | null;
    peso_prom_lb: number | null;
    peso_ref_lb: number | null;
    desviacion_pct: number | null;
    uniformidad_pct?: number | null;
    cv_pct?: number | null;
    obs: string | null;
  }[];
  avesVivas: number;
};

const fmtFecha = (fecha: string) => new Date(`${fecha}T00:00:00`).toLocaleDateString("es-SV");
const fmtPeso = (lb: number) => `${lb.toFixed(2)} lb (${Math.round(lb * 453.59237).toLocaleString("es-SV")} g)`;

export default function ControlPesoForm(props: Props) {
  const [fecha, setFecha] = useState(props.fechaHoy);
  const [muestra, setMuestra] = useState("10");
  const [pesoTotal, setPesoTotal] = useState("");
  const [unidad, setUnidad] = useState<"lb" | "g">("lb");
  const [calculado, setCalculado] = useState(false);
  const [confirmado, setConfirmado] = useState(false);
  const calculo = useMemo(() => calcularControl({
    fecha,
    ingreso: props.ingreso,
    edadIngreso: props.edadIngreso,
    muestra: Number(muestra),
    pesoTotal: Number(pesoTotal),
    unidad,
    curva: props.curva,
    genetica: props.genetica,
    verde: props.verde,
    rojo: props.rojo,
  }), [fecha, muestra, pesoTotal, unidad, props]);
  const hayPeso = Number(pesoTotal) > 0 && Number(muestra) > 0;
  const fueraDeRango = calculado && calculo.desviacion != null && Math.abs(calculo.desviacion) > 50;
  const controlesOrdenados = [...props.controles].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const edades = [...new Set([...props.curva.map((p) => p.edad_dias), ...controlesOrdenados.map((c) => Number(c.edad_dias ?? 0))])].sort((a, b) => a - b);
  const datosGrafica = edades.map((edad) => ({
    edad,
    curva: props.curva.length ? pesoDeCurva(props.curva, props.genetica, edad) : null,
    real: controlesOrdenados.find((c) => Number(c.edad_dias ?? -1) === edad)?.peso_prom_lb ?? null,
  }));

  return <div className="space-y-5">
    <header className="space-y-2">
      <h1 className="text-2xl font-bold">Control semanal de peso</h1>
      <p className="text-base">El control semanal es una muestra para seguir el crecimiento; el pesaje preventa se hace antes de vender, ave por ave, y sirve para calcular la merma.</p>
    </header>

    {props.error && <Aviso>{props.error}</Aviso>}
    <Tarjeta>
      <h2 className="mb-4 text-xl font-semibold">Registrar muestra semanal</h2>
      <form action={guardarControlPeso} className="formulario-grande space-y-4">
        <input type="hidden" name="id_lote" value={props.idLote} />
        <input type="hidden" name="id_control" value={props.idControl} />
        <Campo etiqueta="Fecha"><input className="w-full text-base" name="fecha" type="date" value={fecha} max={props.fechaHoy} onChange={(e) => setFecha(e.target.value)} required /></Campo>
        <CampoNumero etiqueta="Aves de la muestra" unidad="aves" name="aves_muestra" type="number" min="1" step="1" inputMode="numeric" value={muestra} onChange={(e) => setMuestra(e.target.value)} required />
        <CampoNumero etiqueta="Peso total de la muestra" unidad={unidad} name="peso_total" type="number" min="0" step="any" inputMode="decimal" value={pesoTotal} onChange={(e) => { setPesoTotal(e.target.value); setCalculado(true); }} required />
        <SelectorBotones etiqueta="Unidad del peso total" name="unidad" opciones={UNIDADES_PESO} valor={unidad} onCambio={setUnidad} />
        <Campo etiqueta="Observación (opcional)"><textarea name="obs" rows={2} className="w-full text-base" /></Campo>
        {calculado && hayPeso && <section aria-live="polite" className="rounded-lg border p-4">
          <p className="font-semibold">Promedio: {fmtPeso(calculo.promedio)}</p>
          <p>Curva para día {calculo.edad}: {calculo.esperado > 0 ? fmtPeso(calculo.esperado) : "sin referencia"}</p>
          <p>Desviación: {calculo.desviacion == null ? "sin datos" : `${calculo.desviacion > 0 ? "+" : ""}${calculo.desviacion.toFixed(1)}%`}</p>
          <Semaforo estado={calculo.estado === "Sin datos" ? "Atención" : calculo.estado} />
        </section>}
        {fueraDeRango && <div className="space-y-2">
          <Aviso>El promedio se desvía más del 50% de la curva. Revisa la unidad y el peso total antes de guardar.</Aviso>
          <label className="flex min-h-12 items-center gap-3 text-base"><input name="confirmado" type="checkbox" value="si" checked={confirmado} onChange={(e) => setConfirmado(e.target.checked)} required />Sí, revisé la unidad y la muestra</label>
        </div>}
        <PieFormulario titulo="Promedio por ave" total={hayPeso ? `${calculo.promedio.toFixed(2)} lb` : "—"} detalle={hayPeso ? `${Math.round(calculo.promedio * 453.59237).toLocaleString("es-SV")} g${calculo.desviacion == null ? "" : ` · ${calculo.desviacion > 0 ? "+" : ""}${calculo.desviacion.toFixed(1)}% de la curva`}` : "Escribe el peso total"} boton="Guardar peso" disabled={fueraDeRango && !confirmado} />
      </form>
    </Tarjeta>

    <Tarjeta>
      <h2 className="mb-3 text-xl font-semibold">Historial semanal</h2>
      {controlesOrdenados.length === 0 ? <p>Aún no hay controles de peso para este lote.</p> : <div className="space-y-3">
        {[...controlesOrdenados].reverse().map((control, index) => {
          const anterior = controlesOrdenados[controlesOrdenados.indexOf(control) - 1];
          const dias = anterior ? Math.max(0, Math.round((Date.parse(`${control.fecha}T00:00:00Z`) - Date.parse(`${anterior.fecha}T00:00:00Z`)) / 86400000)) : Number(control.edad_dias ?? 0);
          const { gdp, biomasa } = calcularIndicadoresControl({ peso: Number(control.peso_prom_lb ?? 0), pesoAnterior: Number(anterior?.peso_prom_lb ?? props.pesoInicial), dias, avesVivas: props.avesVivas });
          const diasObjetivo = Number(control.peso_prom_lb ?? 0) >= props.objetivo ? 0 : gdp > 0 ? Math.ceil((props.objetivo - Number(control.peso_prom_lb ?? 0)) / gdp) : null;
          const desviacion = Number(control.desviacion_pct ?? 0);
          const estado: "Bien" | "Atención" | "Mal" = Math.abs(desviacion) <= props.verde ? "Bien" : Math.abs(desviacion) <= props.rojo ? "Atención" : "Mal";
          return <article className="rounded-lg border p-3" key={control.id_control}>
            <h3 className="font-semibold">{fmtFecha(control.fecha)} · día {control.edad_dias ?? "—"}</h3>
            <p>Promedio: {fmtPeso(Number(control.peso_prom_lb ?? 0))}</p>
            <p>Esperado: {control.peso_ref_lb == null ? "Sin curva" : fmtPeso(Number(control.peso_ref_lb))} · Desvío: {control.desviacion_pct == null ? "—" : `${desviacion.toFixed(1)}%`}</p>
            {control.uniformidad_pct != null && <p>Uniformidad: {Number(control.uniformidad_pct).toFixed(1)} %{control.cv_pct != null ? ` · CV ${Number(control.cv_pct).toFixed(1)} %` : ""} · {control.aves_muestra ?? "—"} aves pesadas</p>}
            <Semaforo estado={estado} />
            <p>GDP: {gdp.toFixed(3)} lb/día ({Math.round(gdp * 453.59237)} g/día) · Biomasa: {biomasa.toFixed(1)} lb</p>
            <p>Proyección a {props.objetivo} lb: {diasObjetivo == null ? "sin ganancia; no se puede proyectar" : diasObjetivo === 0 ? "objetivo alcanzado" : `~${diasObjetivo} días`}</p>
            {control.obs && <p>{control.obs}</p>}
            {index === 0 && <small>Control más reciente</small>}
          </article>;
        })}
      </div>}
    </Tarjeta>

    <Tarjeta>
      <h2 className="mb-2 text-xl font-semibold">Peso real frente a la curva</h2>
      {datosGrafica.length ? <GraficaPeso datos={datosGrafica} /> : <p>No hay curva de referencia para mostrar.</p>}
    </Tarjeta>
  </div>;
}
