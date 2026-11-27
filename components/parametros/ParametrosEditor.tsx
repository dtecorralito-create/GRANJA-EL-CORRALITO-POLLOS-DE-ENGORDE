"use client";

import { useMemo, useState, useTransition } from "react";
import { RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/shadcn/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/shadcn/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/shadcn/dialog";
import { Input } from "@/components/ui/shadcn/input";
import { Label } from "@/components/ui/shadcn/label";
import { guardarParametros, restaurarParametro } from "@/app/parametros/actions";
import { VALORES_PREDETERMINADOS, validarParametros, type ValorParametro } from "@/lib/parametros-reglas";
import type { ParametroOperativo } from "@/lib/db/tipos-parametros";

const DESCRIPCIONES: Record<string, [string, string]> = {
  RENDIMIENTO_PCT: ["Rendimiento esperado de la canal", "%"], PRECIO_LB_DEFAULT: ["Precio de venta sugerido por libra", "USD/lb"], EDAD_INGRESO_DIAS: ["Edad de las aves al llegar", "días"], OUTLIER_DESV_PCT: ["Diferencia para marcar un peso fuera de rango", "%"],
  CAPITAL_MINIMO: ["Capital mínimo recomendado", "USD"], RUNWAY_MESES_MIN: ["Meses mínimos de operación recomendados", "meses"], PESO_OBJETIVO_LB: ["Peso final deseado por ave", "lb"], GANANCIA_MIN_PCT: ["Ganancia mínima deseada", "%"], GANANCIA_MAX_PCT: ["Ganancia alta esperada", "%"],
  MORT_SEM1_VERDE: ["Mortalidad buena durante la primera semana", "%"], MORT_SEM1_ROJO: ["Mortalidad alta durante la primera semana", "%"], TEMP_AMPLITUD_VERDE: ["Diferencia de temperatura adecuada", "°C"], TEMP_AMPLITUD_ROJO: ["Diferencia de temperatura alta", "°C"],
  ALIMENTO_DIAS_MIN: ["Días mínimos de alimento disponible", "días"], STOCK_MIN_LB: ["Aviso cuando queden menos libras de alimento", "lb"], DESPERDICIO_ALERTA_PCT: ["Aviso de desperdicio de alimento", "%"],
  VIAB_VERDE: ["Viabilidad buena", "%"], VIAB_ROJO: ["Viabilidad baja", "%"], MORT_VERDE: ["Mortalidad buena hasta", "%"], MORT_ROJO: ["Mortalidad alta desde", "%"], ICA_VERDE: ["Conversión alimenticia buena hasta", "ICA"], ICA_ROJO: ["Conversión alimenticia alta desde", "ICA"], GDP_VERDE: ["Ganancia diaria buena desde", "lb/día"], GDP_ROJO: ["Ganancia diaria baja hasta", "lb/día"], IEP_VERDE: ["Índice productivo bueno desde", "puntos"], IEP_ROJO: ["Índice productivo bajo hasta", "puntos"], CV_VERDE: ["Variación de peso buena hasta", "%"], CV_ROJO: ["Variación de peso alta desde", "%"], DENS_MIN: ["Densidad mínima", "aves/m²"], DENS_MAX: ["Densidad máxima", "aves/m²"],
  COSTOLB_VERDE: ["Costo por libra bueno hasta", "USD/lb"], COSTOLB_ROJO: ["Costo por libra alto desde", "USD/lb"], MARGENLB_VERDE: ["Margen por libra bueno desde", "USD/lb"], MARGENLB_ROJO: ["Margen por libra bajo hasta", "USD/lb"], RENT_VERDE: ["Rentabilidad buena desde", "%"], RENT_ROJO: ["Rentabilidad baja hasta", "%"], COSTOAVE_VERDE: ["Costo por ave bueno hasta", "USD/ave"], COSTOAVE_ROJO: ["Costo por ave alto desde", "USD/ave"], PCTALI_VERDE: ["Alimento como parte del costo: bueno hasta", "%"], PCTALI_ROJO: ["Alimento como parte del costo: alto desde", "%"], PE_VERDE: ["Punto de equilibrio bueno hasta", "%"], PE_ROJO: ["Punto de equilibrio alto desde", "%"], ROI_VERDE: ["Retorno bueno desde", "veces"], ROI_ROJO: ["Retorno bajo hasta", "veces"], MERMA_VERDE: ["Merma normal hasta", "%"], MERMA_ROJO: ["Merma alta desde", "%"], PESO_DESV_VERDE: ["Diferencia de peso buena hasta", "%"], PESO_DESV_ROJO: ["Diferencia de peso alta desde", "%"], CONSUMO_DESV_VERDE: ["Diferencia de consumo buena hasta", "%"], CONSUMO_DESV_ROJO: ["Diferencia de consumo alta desde", "%"],
};

const GRUPOS: { titulo: string; descripcion: string; prefijos: string[] }[] = [
  { titulo: "Etapas y días", descripcion: "Define referencias de ingreso, duración y peso objetivo del lote.", prefijos: ["EDAD_INGRESO", "PESO_OBJETIVO", "GANANCIA_"] },
  { titulo: "Semáforos de mortalidad, peso, ICA y merma", descripcion: "Ajusta los límites que marcan resultados buenos o que requieren atención.", prefijos: ["MORT", "VIAB", "TEMP_", "PESO_DESV", "ICA", "GDP", "IEP", "CV", "DENS", "MERMA"] },
  { titulo: "Precios y rendimiento", descripcion: "Establece referencias financieras y de rendimiento productivo.", prefijos: ["COSTO", "MARGEN", "RENT", "CAPITAL", "RUNWAY", "PRECIO", "ROI", "PE", "RENDIMIENTO"] },
  { titulo: "Alimento", descripcion: "Configura existencias, consumo y desperdicio de alimento.", prefijos: ["ALIMENTO", "STOCK", "DESPERDICIO", "PCTALI", "CONSUMO"] },
  { titulo: "Atípicos y otros", descripcion: "Parámetros generales utilizados por la operación.", prefijos: ["OUTLIER"] },
];

function grupoDe(nombre: string) {
  return GRUPOS.find((grupo) => grupo.prefijos.some((prefijo) => nombre.startsWith(prefijo))) ?? GRUPOS[4];
}

export function ParametrosEditor({ iniciales }: { iniciales: ParametroOperativo[] }) {
  const [valores, setValores] = useState<Record<string, string>>(() => Object.fromEntries(iniciales.map((fila) => [fila.nombre, fila.valor == null ? "" : String(fila.valor)])));
  const [modal, setModal] = useState<"guardar" | "restaurar" | null>(null);
  const [restaurar, setRestaurar] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [pendiente, iniciar] = useTransition();
  const filas: ValorParametro[] = useMemo(() => iniciales.map((fila) => ({ nombre: fila.nombre, valor: valores[fila.nombre]?.trim() === "" ? null : Number(valores[fila.nombre]) })), [iniciales, valores]);
  const errores = validarParametros(filas);
  const cambios = iniciales.some((fila) => Number(valores[fila.nombre]) !== fila.valor);

  function confirmarGuardar() {
    iniciar(async () => {
      setError("");
      const resultado = await guardarParametros(filas);
      setModal(null);
      if (resultado.ok) setMensaje(resultado.mensaje);
      else setError(resultado.mensaje);
    });
  }

  function confirmarRestaurar() {
    if (!restaurar) return;
    iniciar(async () => {
      setError("");
      const resultado = await restaurarParametro(restaurar);
      if (resultado.ok) {
        setValores((actual) => ({ ...actual, [restaurar]: String(VALORES_PREDETERMINADOS[restaurar]) }));
        setMensaje(resultado.mensaje);
      } else setError(resultado.mensaje);
      setModal(null);
      setRestaurar(null);
    });
  }

  return <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 pb-28 sm:px-6">
    <header><h1 className="text-2xl font-semibold tracking-tight">Parámetros</h1><p className="mt-1 text-sm text-muted-foreground">Ajusta los valores que usa la granja para sus avisos e indicadores.</p></header>
    {mensaje && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{mensaje}</p>}
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">{error}</p>}
    {errores.length > 0 && <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950"><p className="font-medium">Revisa los valores antes de guardar.</p><p className="mt-1">{errores[0]}</p></div>}
    {GRUPOS.map((grupo) => {
      const grupoFilas = iniciales.filter((fila) => grupoDe(fila.nombre).titulo === grupo.titulo);
      if (!grupoFilas.length) return null;
      return <Card key={grupo.titulo} className="border-white/70 bg-white/80 shadow-sm">
        <CardHeader><CardTitle className="text-lg">{grupo.titulo}</CardTitle><CardDescription>{grupo.descripcion}</CardDescription></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {grupoFilas.map((fila) => {
            const [descripcion, unidad] = DESCRIPCIONES[fila.nombre] ?? [fila.nombre, ""];
            return <div key={fila.nombre} className="min-w-0 rounded-lg border border-slate-200/80 p-3">
              <div className="mb-2 flex min-h-10 items-start justify-between gap-2"><Label htmlFor={fila.nombre} className="text-sm leading-5">{descripcion}<span className="ml-1 whitespace-nowrap text-muted-foreground">({unidad})</span></Label>
                <Button type="button" variant="ghost" size="icon" aria-label={`Restaurar ${fila.nombre}`} title="Restaurar valor de la app actual" className="size-9 shrink-0" onClick={() => { setRestaurar(fila.nombre); setModal("restaurar"); }}><RotateCcw className="size-4" /></Button></div>
              <Input id={fila.nombre} inputMode="decimal" type="number" step="any" value={valores[fila.nombre] ?? ""} onChange={(evento) => { setValores((actual) => ({ ...actual, [fila.nombre]: evento.target.value })); setMensaje(""); }} className="h-12 text-base tabular-nums" aria-label={`${descripcion} en ${unidad}`} />
              <p className="mt-1 text-xs text-muted-foreground">Código: {fila.nombre}</p>
            </div>;
          })}
        </CardContent>
      </Card>;
    })}
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 p-3 backdrop-blur-sm sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-0">
      <div className="mx-auto max-w-5xl sm:flex sm:justify-end"><Button type="button" className="h-12 w-full gap-2 text-base sm:w-auto" disabled={!cambios || errores.length > 0 || pendiente} onClick={() => setModal("guardar")}><Save className="size-4" />Guardar cambios</Button></div>
    </div>
    <Dialog open={modal === "guardar"} onOpenChange={(abierto) => !abierto && setModal(null)}><DialogContent><DialogHeader><DialogTitle>Guardar parámetros</DialogTitle><DialogDescription>Se guardarán los valores editados. ¿Confirmas los cambios?</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setModal(null)}>Revisar</Button><Button disabled={pendiente} onClick={confirmarGuardar}>Confirmar y guardar</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={modal === "restaurar"} onOpenChange={(abierto) => !abierto && setModal(null)}><DialogContent><DialogHeader><DialogTitle>Restaurar valor predeterminado</DialogTitle><DialogDescription>¿Restaurar {restaurar} al valor {restaurar ? VALORES_PREDETERMINADOS[restaurar] : ""} de la app actual?</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setModal(null)}>Cancelar</Button><Button disabled={pendiente} onClick={confirmarRestaurar}>Restaurar parámetro</Button></DialogFooter></DialogContent></Dialog>
  </main>;
}
