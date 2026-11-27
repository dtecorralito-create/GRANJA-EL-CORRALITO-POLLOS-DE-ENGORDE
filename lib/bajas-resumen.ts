export type BajaRegistro = { fecha: string; motivo: string; num_ave?: number | null };

export function resumirBajas(registros: BajaRegistro[], avesIniciales: number) {
  const porMotivo = new Map<string, number>();
  const porSemana = new Map<string, number>();
  for (const registro of registros) {
    porMotivo.set(registro.motivo, (porMotivo.get(registro.motivo) ?? 0) + 1);
    const fecha = new Date(`${registro.fecha}T00:00:00Z`);
    const dia = (fecha.getUTCDay() + 6) % 7;
    fecha.setUTCDate(fecha.getUTCDate() - dia);
    const semana = fecha.toISOString().slice(0, 10);
    porSemana.set(semana, (porSemana.get(semana) ?? 0) + 1);
  }
  const total = registros.length;
  return {
    total,
    porcentaje: avesIniciales > 0 ? (total / avesIniciales) * 100 : 0,
    porMotivo: [...porMotivo].map(([motivo, cantidad]) => ({ motivo, cantidad })).sort((a, b) => b.cantidad - a.cantidad || a.motivo.localeCompare(b.motivo)),
    porSemana: [...porSemana].map(([inicio, cantidad]) => ({ inicio, cantidad })).sort((a, b) => b.inicio.localeCompare(a.inicio)),
  };
}
