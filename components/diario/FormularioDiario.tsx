"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Aviso, Campo, CampoNumero } from "@/components/ui";
import { PieFormulario, SelectorBotones, UNIDADES_PESO } from "@/components/ui/formulario";
import { guardarDiario, type EstadoDiario } from "@/app/lotes/[id]/control/diario/actions";

const inicial: EstadoDiario = {};
const tipos = ["Preinicial", "Inicial", "Crecimiento", "Engorde", "Finalizador", "Maíz quebrado"] as const;

export function FormularioDiario({ idLote, hoy, idRegistro, activo, stock, tipoInicial }: { idLote: string; hoy: string; idRegistro: string; activo: boolean; stock: Record<string, number>; tipoInicial: string }) {
  const [estado, accion, pendiente] = useActionState(guardarDiario, inicial);
  // Al terminar de guardar, React limpia el formulario por su cuenta y las listas vuelven a su
  // primera opción aunque el estado no cambie. Volvemos a montar el formulario (key) para que
  // lo que se ve coincida siempre con lo que se calcula y se envía.
  const [version, setVersion] = useState(0);
  const [idActual, setIdActual] = useState(idRegistro);
  const [tipo, setTipo] = useState(tipoInicial);
  const [entregar, setEntregar] = useState(false);
  const [cantidadBodega, setCantidadBodega] = useState("");
  // Mezcla en el cambio de etapa: un segundo alimento el mismo día.
  const [mezcla, setMezcla] = useState(false);
  const [tipo2, setTipo2] = useState<string>(tipos.find((t) => t !== tipoInicial) ?? "Inicial");
  const [cantidad2, setCantidad2] = useState("");
  const [consumo, setConsumo] = useState("");
  const [unidad, setUnidad] = useState<"lb" | "g">("lb");
  const saldo2 = stock[tipo2] ?? 0;
  const saldo = stock[tipo] ?? 0;
  // Con dos alimentos, el consumo escrito es el TOTAL del día: al primero le toca lo que falta.
  const totalLb = (Number(consumo) || 0) / (unidad === "g" ? 453.59237 : 1);
  const parte1 = Math.max(0, totalLb - (Number(cantidad2) || 0));
  const entregado1 = mezcla ? parte1 : Number(cantidadBodega) || 0;
  const restante = useMemo(() => saldo - entregado1, [saldo, entregado1]);
  const sinCompra = saldo <= 0;
  useEffect(() => {
    if (estado === inicial) return;
    if (estado.exito) {
      setIdActual(crypto.randomUUID());
      setEntregar(false);
      setCantidadBodega("");
      setMezcla(false);
      setCantidad2("");
      setConsumo("");
    }
    setVersion((v) => v + 1);
  }, [estado]);
  return <div>
    <p className="mb-3">Anota el alimento consumido hoy. También puedes guardar una observación sin consumo.</p>
    {!activo && <Aviso>Este lote está cerrado. No se pueden agregar registros diarios.</Aviso>}
    {estado.error && <Aviso>{estado.error}</Aviso>}
    {estado.exito && <Aviso tipo="exito">{estado.exito}</Aviso>}
    <form key={version} action={accion} className="rejilla-formulario formulario-grande">
      <input type="hidden" name="id_lote" value={idLote} />
      <input type="hidden" name="id_registro" value={idActual} />
      <input type="hidden" name="id_operacion" value={idActual} />
      <Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={hoy} max={hoy} required disabled={!activo} /></Campo>
      <CampoNumero etiqueta="Consumo total del día" unidad={unidad} name="consumo" type="number" min="0" step="any" value={consumo} onChange={(e) => setConsumo(e.target.value)} disabled={!activo} />
      <div className="campo-completo"><SelectorBotones etiqueta="Unidad del consumo" name="unidad" opciones={UNIDADES_PESO} valor={unidad} onCambio={setUnidad} disabled={!activo} /></div>
      <div className="campo-completo"><Campo etiqueta="Tipo de alimento"><select name="tipo_alimento" value={tipo} onChange={(e) => { const nuevo = e.target.value; setTipo(nuevo); if (nuevo === tipo2) setTipo2(tipos.find((t) => t !== nuevo) ?? "Inicial"); }}>{tipos.map((t) => <option key={t}>{t}</option>)}</select></Campo><p className="tabular-nums">En bodega: {saldo.toFixed(2)} lb ({(saldo / 100).toFixed(2)} bultos)</p></div>
      <div className="campo-completo rounded-xl border border-slate-200 p-4">
        <label className="flex min-h-11 items-center gap-3 text-base"><input type="checkbox" name="entregar_bodega" checked={entregar} onChange={(e) => setEntregar(e.target.checked)} disabled={!activo || sinCompra} />Entregar alimento desde bodega</label>
        {entregar && mezcla && <p aria-live="polite" className="tabular-nums">Saldrán de bodega {parte1.toFixed(2)} lb de {tipo} y {(Number(cantidad2) || 0).toFixed(2)} lb de {tipo2}. Quedarán {Math.max(0, restante).toFixed(2)} lb de {tipo}.</p>}
        {entregar && !mezcla && <><CampoNumero etiqueta="Alimento entregado hoy" unidad="lb" name="cantidad_bodega" type="number" inputMode="decimal" min="0.01" max={saldo} step="any" value={cantidadBodega} onChange={(e) => setCantidadBodega(e.target.value)} required /><p aria-live="polite" className="tabular-nums">Quedarán {Math.max(0, restante).toFixed(2)} lb ({(Math.max(0, restante) / 100).toFixed(2)} bultos) de {tipo}.</p></>}
        {sinCompra && <Aviso>No hay compras de {tipo} en bodega. <Link href={`/lotes/${encodeURIComponent(idLote)}/alimento`}>Ir a Bodega › Registrar compra</Link></Aviso>}
      </div>
      <div className="campo-completo rounded-xl border border-slate-200 p-4">
        <label className="flex min-h-11 items-center gap-3 text-base"><input type="checkbox" name="mezcla" checked={mezcla} onChange={(e) => setMezcla(e.target.checked)} disabled={!activo} />Hoy di dos tipos de alimento (divide el consumo total)</label>
        {mezcla && <>
          <Campo etiqueta="Segundo alimento"><select name="tipo_mezcla" value={tipo2} onChange={(e) => setTipo2(e.target.value)}>{tipos.filter((t) => t !== tipo).map((t) => <option key={t}>{t}</option>)}</select></Campo>
          <CampoNumero etiqueta={`¿Cuánto fue de ${tipo2}?`} unidad="lb" name="consumo_mezcla" type="number" inputMode="decimal" min="0.01" step="any" value={cantidad2} onChange={(e) => setCantidad2(e.target.value)} required />
          <p aria-live="polite" className="tabular-nums font-medium">Total {totalLb.toFixed(2)} lb = {parte1.toFixed(2)} lb de {tipo} + {(Number(cantidad2) || 0).toFixed(2)} lb de {tipo2}</p>
          {(Number(cantidad2) || 0) >= totalLb && totalLb > 0 && <Aviso>La parte de {tipo2} debe ser menor que el consumo total del día.</Aviso>}
          <p className="tabular-nums">En bodega: {saldo2.toFixed(2)} lb de {tipo2}.</p>
        </>}
      </div>
      <CampoNumero etiqueta="Agua" unidad="L" name="agua" type="number" min="0" step="any" disabled={!activo} />
      <CampoNumero etiqueta="Temperatura mínima" unidad="°C" name="temp_min" type="number" min="0" max="50" step="any" disabled={!activo} />
      <CampoNumero etiqueta="Temperatura máxima" unidad="°C" name="temp_max" type="number" min="0" max="50" step="any" disabled={!activo} />
      <div className="campo-completo"><Campo etiqueta="Observación"><textarea name="obs" disabled={!activo} /></Campo></div>
      <PieFormulario titulo="Consumo del día" total={`${totalLb.toFixed(2)} lb`} detalle={mezcla ? `${parte1.toFixed(2)} lb de ${tipo} + ${(Number(cantidad2) || 0).toFixed(2)} lb de ${tipo2}` : tipo} boton={pendiente ? "Guardando…" : "Guardar"} disabled={!activo || pendiente} />
    </form>
    <div className="acciones"><Link className="boton boton-secundario" href={`/lotes/${encodeURIComponent(idLote)}/control/mortalidad`}>Registrar bajas</Link><Link className="boton boton-secundario" href={`/lotes/${encodeURIComponent(idLote)}/control/pesos`}>Pesar</Link></div>
  </div>;
}
