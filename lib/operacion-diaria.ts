import type { TablaReferencia } from "@/lib/db/tipos";

export type Estado = "Bien" | "Atención" | "Mal" | "Sin datos";

export function edadOperacion(ingreso: string, fecha: string, edadIngreso = 1): number {
  const d = (s: string) => { const [y, m, dia] = s.split("-").map(Number); return Date.UTC(y, m - 1, dia); };
  return Math.max(0, Math.round((d(fecha) - d(ingreso)) / 86400000) + edadIngreso);
}

export function referencia(curva: TablaReferencia[], genetica: string, edad: number, campo: "peso_lb" | "consumo_dia_lb" = "peso_lb"): number {
  const propias = curva.filter((x) => x.genetica === genetica);
  const filas = (propias.length ? propias : curva.filter((x) => x.genetica === "ESTANDAR")).sort((a, b) => a.edad_dias - b.edad_dias);
  const pts = filas.map((x) => [x.edad_dias, x[campo]] as const).filter((x): x is readonly [number, number] => x[1] != null);
  if (!pts.length) return 0;
  if (pts.length === 1 || edad <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (edad <= pts[i][0]) return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * (edad - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
  const a = pts[pts.length - 2], b = pts[pts.length - 1];
  return b[1] + (b[1] - a[1]) * (edad - b[0]) / (b[0] - a[0]);
}

export function estado(valor: number | null | undefined, verde: number, rojo: number): Estado {
  if (valor == null || !Number.isFinite(valor)) return "Sin datos";
  const menorEsMejor = verde < rojo;
  return menorEsMejor ? valor <= verde ? "Bien" : valor <= rojo ? "Atención" : "Mal" : valor >= verde ? "Bien" : valor >= rojo ? "Atención" : "Mal";
}

export function desviacion(valor: number, referenciaValor: number): number { return referenciaValor ? (valor - referenciaValor) / referenciaValor * 100 : 0; }
export function estadoDesviacionPeso(desvioPct: number | null, verde: number, rojo: number): Estado { return desvioPct == null ? "Sin datos" : desvioPct >= -verde ? "Bien" : desvioPct >= -rojo ? "Atención" : "Mal"; }
export function gdp(actual: number, anterior: number, dias: number): number { return dias > 0 ? (actual - anterior) / dias : 0; }
export function biomasa(vivas: number, promedioLb: number): number { return vivas * promedioLb; }
export function diasProyectados(actual: number, objetivo: number, gdpLbDia: number): number | null { return actual >= objetivo ? 0 : gdpLbDia > 0 ? Math.ceil((objetivo - actual) / gdpLbDia) : null; }
export function resumenMortalidad(bajas: { motivo: string }[], iniciales: number) {
  const motivos = new Map<string, number>();
  for (const baja of bajas) motivos.set(baja.motivo || "Sin motivo", (motivos.get(baja.motivo || "Sin motivo") ?? 0) + 1);
  return { total: bajas.length, porcentaje: iniciales ? bajas.length / iniciales * 100 : 0, porMotivo: [...motivos].map(([motivo, cantidad]) => ({ motivo, cantidad })).sort((a, b) => b.cantidad - a.cantidad) };
}

export function analisisDiario(consumoTotal: number, vivas: number, refPorAve: number, tempMin: number | null, tempMax: number | null, desvVerde: number, desvRojo: number, ampVerde: number, ampRojo: number) {
  const porAve = vivas ? consumoTotal / vivas : 0;
  const desv = desviacion(porAve, refPorAve);
  const consumoEstado = !consumoTotal || !refPorAve ? "Sin datos" : estado(Math.abs(desv), desvVerde, desvRojo);
  const amplitud = tempMin == null || tempMax == null ? null : tempMax - tempMin;
  const tempEstado = amplitud == null ? "Sin datos" : estado(amplitud, ampVerde, ampRojo);
  const alerta = [consumoEstado, tempEstado].includes("Mal") ? "Mal" : [consumoEstado, tempEstado].includes("Atención") ? "Atención" : "Bien";
  const revisar = desv > desvVerde ? "Revisa desperdicio, comederos y roedores." : desv < -desvVerde ? "Revisa salud, temperatura, agua y disponibilidad de alimento." : "Las aves están comiendo lo esperado para su edad.";
  return { porAve, desviacion: desv, consumoEstado, amplitud, tempEstado, estado: alerta, frase: alerta === "Bien" ? "Vamos BIEN" : alerta === "Atención" ? "ATENCIÓN" : "Vamos MAL", revisar };
}
