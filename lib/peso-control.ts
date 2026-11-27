import { GRAMOS_POR_LIBRA } from "@/lib/alimento";
import { curvaDeGenetica } from "@/lib/curva-referencia";

export type PuntoCurva = { genetica: string; edad_dias: number; peso_lb: number | null };
export type ControlPeso = {
  id_control: string;
  fecha: string;
  edad_dias: number | null;
  aves_muestra: number | null;
  peso_prom_lb: number | null;
  peso_ref_lb: number | null;
  desviacion_pct: number | null;
  obs: string | null;
};

export function calcularIndicadoresControl(input: { peso: number; pesoAnterior: number; dias: number; avesVivas: number }) {
  const gdp = input.dias > 0 ? (input.peso - input.pesoAnterior) / input.dias : 0;
  return { gdp, biomasa: input.avesVivas * input.peso };
}

export function aLibras(peso: number, unidad: "lb" | "g"): number {
  return unidad === "g" ? peso / GRAMOS_POR_LIBRA : peso;
}

export function calcularMuestraInicial(pesoTotal: number, aves: number, unidad: "lb" | "g") {
  const totalLb = aLibras(pesoTotal, unidad);
  const promedioLb = aves > 0 ? totalLb / aves : 0;
  return { totalLb, promedioLb, promedioG: promedioLb * GRAMOS_POR_LIBRA };
}

export function edadEnDias(ingreso: string, fecha: string, edadIngreso = 1): number {
  const instante = (valor: string) => {
    const [ano, mes, dia] = valor.split("-").map(Number);
    return Date.UTC(ano, mes - 1, dia);
  };
  return Math.max(0, Math.round((instante(fecha) - instante(ingreso)) / 86400000) + edadIngreso);
}

export function pesoDeCurva(filas: PuntoCurva[], genetica: string, edad: number): number {
  const puntos = curvaDeGenetica(filas, genetica).filter((fila) => fila.peso_lb != null);
  if (!puntos.length) return 0;
  if (puntos.length === 1 || edad <= puntos[0].edad_dias) return Number(puntos[0].peso_lb);
  for (let i = 1; i < puntos.length; i++) {
    if (edad <= puntos[i].edad_dias) {
      const anterior = puntos[i - 1];
      const actual = puntos[i];
      return Number(anterior.peso_lb) + (Number(actual.peso_lb) - Number(anterior.peso_lb)) * (edad - anterior.edad_dias) / (actual.edad_dias - anterior.edad_dias);
    }
  }
  const anterior = puntos[puntos.length - 2];
  const actual = puntos[puntos.length - 1];
  return Number(actual.peso_lb) + (Number(actual.peso_lb) - Number(anterior.peso_lb)) * (edad - actual.edad_dias) / (actual.edad_dias - anterior.edad_dias);
}

export function calcularControl(input: {
  fecha: string;
  ingreso: string;
  edadIngreso: number;
  muestra: number;
  pesoTotal: number;
  unidad: "lb" | "g";
  curva: PuntoCurva[];
  genetica: string;
  verde: number;
  rojo: number;
}) {
  const totalLb = aLibras(input.pesoTotal, input.unidad);
  const promedio = input.muestra > 0 ? totalLb / input.muestra : 0;
  const edad = edadEnDias(input.ingreso, input.fecha, input.edadIngreso);
  const esperado = pesoDeCurva(input.curva, input.genetica, edad);
  const desviacion = esperado > 0 ? (promedio - esperado) / esperado * 100 : null;
  const absoluta = desviacion == null ? null : Math.abs(desviacion);
  const estado: "Bien" | "Atención" | "Mal" | "Sin datos" = absoluta == null ? "Sin datos" : absoluta <= input.verde ? "Bien" : absoluta <= input.rojo ? "Atención" : "Mal";
  return { totalLb, promedio, promedioG: promedio * GRAMOS_POR_LIBRA, edad, esperado, esperadoG: esperado * GRAMOS_POR_LIBRA, desviacion, estado };
}

export function diasEntre(fechaA: string, fechaB: string): number {
  const a = Date.parse(`${fechaA}T00:00:00Z`);
  const b = Date.parse(`${fechaB}T00:00:00Z`);
  return Math.max(0, Math.round((b - a) / 86400000));
}

export function analizarHistorial(controles: ControlPeso[], vivas: number, objetivo: number) {
  const ordenados = [...controles].sort((a, b) => a.fecha.localeCompare(b.fecha));
  return ordenados.map((control, indice) => {
    const anterior = ordenados[indice - 1];
    const peso = Number(control.peso_prom_lb ?? 0);
    const dias = anterior ? diasEntre(anterior.fecha, control.fecha) : control.edad_dias ?? 0;
    const base = Number(anterior?.peso_prom_lb ?? 0);
    const gdp = dias > 0 ? (peso - base) / dias : 0;
    const biomasa = vivas * peso;
    const proyeccion = peso >= objetivo ? 0 : gdp > 0 ? Math.ceil((objetivo - peso) / gdp) : null;
    return { ...control, gdp, biomasa, proyeccion };
  });
}
