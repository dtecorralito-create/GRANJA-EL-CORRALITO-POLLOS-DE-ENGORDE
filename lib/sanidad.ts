/** Cálculos de retiro sanitario usando fechas ISO (AAAA-MM-DD). */
export type RegistroSanidadRetiro = { fecha: string; dias_retiro: number | null; producto?: string | null };

export function fechaFinRetiro(fecha: string, diasRetiro: number): string {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  const fin = new Date(Date.UTC(anio, mes - 1, dia + Math.max(0, Math.floor(diasRetiro))));
  return fin.toISOString().slice(0, 10);
}

export function retiroActivo(registros: RegistroSanidadRetiro[], hoy: string) {
  const activos = registros
    .map((registro) => ({ ...registro, fin: fechaFinRetiro(registro.fecha, registro.dias_retiro ?? 0) }))
    .filter((registro) => (registro.dias_retiro ?? 0) > 0 && registro.fin >= hoy)
    .sort((a, b) => b.fin.localeCompare(a.fin));
  return activos[0] ?? null;
}
