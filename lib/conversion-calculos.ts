export type SemaforoConversion = "verde" | "amarillo" | "rojo" | "info";
export type RegistroConversion = { fecha: string; consumo_alimento_lb: number | null };
export type EntregaConversion = { fecha: string; cantidad_lb: number };
export type ControlConversion = { fecha: string; edad_dias: number; peso_prom_lb: number };
export type ReferenciaConversion = { edad_dias: number; peso_lb: number | null; consumo_dia_lb: number | null };
export type SemanaConversion = { semana: number; edad: number; desde: string; hasta: string; alimentoLb: number; alimentoAcumuladoLb: number; pesoLb: number | null; biomasaLb: number | null; gananciaLb: number | null; avesVivas: number; real: number | null; acumulada: number | null; esperada: number | null; desviacionPct: number | null; estado: SemaforoConversion };

function interpolar(referencias: ReferenciaConversion[], edad: number, campo: "peso_lb" | "consumo_dia_lb"): number {
  const puntos = referencias.filter((fila) => fila[campo] != null).sort((a, b) => a.edad_dias - b.edad_dias);
  if (!puntos.length) return 0;
  if (edad <= puntos[0].edad_dias) return Number(puntos[0][campo]);
  for (let i = 1; i < puntos.length; i++) {
    if (edad <= puntos[i].edad_dias) {
      const a = puntos[i - 1]; const b = puntos[i];
      return Number(a[campo]) + (Number(b[campo]) - Number(a[campo])) * (edad - a.edad_dias) / (b.edad_dias - a.edad_dias);
    }
  }
  const a = puntos[puntos.length - 2] ?? puntos[0]; const b = puntos[puntos.length - 1];
  return a === b ? Number(b[campo]) : Number(b[campo]) + (Number(b[campo]) - Number(a[campo])) * (edad - b.edad_dias) / (b.edad_dias - a.edad_dias);
}

export function conversionEsperada(referencias: ReferenciaConversion[], semana: number): number | null {
  const inicio = 7 * (semana - 1); const fin = 7 * semana;
  const alimento = Array.from({ length: 7 }, (_, i) => interpolar(referencias, inicio + i + 1, "consumo_dia_lb")).reduce((a, b) => a + b, 0);
  const ganancia = interpolar(referencias, fin, "peso_lb") - interpolar(referencias, inicio, "peso_lb");
  return ganancia > 0 ? alimento / ganancia : null;
}

export function calcularConversionSemanal(input: {
  ingreso: string; fechaFin: string; edadIngreso: number; pesoInicial: number; avesIniciales: number; bajasPorFecha: { fecha: string; cantidad: number }[];
  registros: RegistroConversion[]; entregas: EntregaConversion[]; controles: ControlConversion[]; referencias: ReferenciaConversion[];
  verde: number; rojo: number;
}): SemanaConversion[] {
  const inicio = Date.parse(`${input.ingreso}T00:00:00Z`); const fin = Date.parse(`${input.fechaFin}T00:00:00Z`);
  if (!Number.isFinite(inicio) || !Number.isFinite(fin) || fin < inicio) return [];
  const semanas = Math.min(8, Math.max(1, Math.ceil((fin - inicio + 1) / 604800000)));
  let pesoPrevio = input.controles.filter((c) => c.fecha < input.ingreso).sort((a,b) => b.fecha.localeCompare(a.fecha))[0]?.peso_prom_lb ?? 0;
  let avesPrevias = input.avesIniciales; let alimentoAcum = 0; let gananciaAcum = 0;
  if (!pesoPrevio) pesoPrevio = input.pesoInicial;
  const salida: SemanaConversion[] = [];
  for (let semana = 1; semana <= semanas; semana++) {
    const desdeMs = inicio + (semana - 1) * 604800000; const hastaMs = Math.min(inicio + semana * 604800000 - 86400000, fin);
    const desde = new Date(desdeMs).toISOString().slice(0, 10); const hasta = new Date(hastaMs).toISOString().slice(0, 10);
    const dias = (fecha: string) => Date.parse(`${fecha}T00:00:00Z`);
    const diarios = input.registros.filter((r) => r.fecha >= desde && r.fecha <= hasta).reduce((s, r) => s + Number(r.consumo_alimento_lb ?? 0), 0);
    const entregado = input.entregas.filter((r) => r.fecha >= desde && r.fecha <= hasta).reduce((s, r) => s + Number(r.cantidad_lb ?? 0), 0);
    const alimento = diarios > 0 ? diarios : entregado;
    const objetivo = inicio + semana * 604800000 - 86400000;
    const control = input.controles.filter((c) => dias(c.fecha) <= fin).sort((a, b) => Math.abs(dias(a.fecha) - objetivo) - Math.abs(dias(b.fecha) - objetivo))[0];
    const usar = control && Math.abs(dias(control.fecha) - objetivo) <= 604800000 ? control : null;
    const aves = Math.max(0, input.avesIniciales - input.bajasPorFecha.filter((b) => b.fecha <= hasta).reduce((s,b) => s + b.cantidad, 0));
    const peso = usar ? Number(usar.peso_prom_lb) : null;
    const ganancia = peso && pesoPrevio > 0 ? Math.max(0, (peso - pesoPrevio) * Math.max(0, Math.min(avesPrevias, aves))) : null;
    const real = ganancia && ganancia > 0 ? alimento / ganancia : null;
    const esperada = conversionEsperada(input.referencias, semana);
    const desviacionPct = real != null && esperada ? (real - esperada) / esperada * 100 : null;
    const estado: SemaforoConversion = desviacionPct == null ? "info" : desviacionPct <= input.verde ? "verde" : desviacionPct <= input.rojo ? "amarillo" : "rojo";
    const edad = Math.floor((hastaMs - inicio) / 86400000) + input.edadIngreso;
    salida.push({ semana, edad, desde, hasta, alimentoLb: alimento, alimentoAcumuladoLb: alimentoAcum + alimento, pesoLb: peso, biomasaLb: peso == null ? null : peso * aves, gananciaLb: ganancia, avesVivas: aves, real, acumulada: gananciaAcum + (ganancia ?? 0) > 0 ? (alimentoAcum + alimento) / (gananciaAcum + (ganancia ?? 0)) : null, esperada, desviacionPct, estado });
    alimentoAcum += alimento;
    if (peso != null) { pesoPrevio = peso; avesPrevias = aves; gananciaAcum += ganancia ?? 0; }
  }
  return salida;
}






