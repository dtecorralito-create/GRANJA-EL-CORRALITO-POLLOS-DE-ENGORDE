// Agrupa los registros diarios por fecha: si en el cambio de etapa se mezclan alimentos,
// el día tiene varios registros (uno por tipo) y el consumo real es la SUMA.

export type RegistroDiarioFila = {
  fecha: string;
  consumo_alimento_lb: number | string | null;
  tipo_alimento: string | null;
  agua: number | string | null;
  temp_min_c: number | string | null;
  temp_max_c: number | string | null;
  obs: string | null;
};

export type DiaDiario = {
  fecha: string;
  consumoLb: number | null;
  tipos: { tipo: string; lb: number }[];
  agua: number | null;
  tempMin: number | null;
  tempMax: number | null;
  obs: string[];
};

const num = (v: number | string | null) => (v === null || v === "" ? null : Number(v));

export function agruparPorDia(filas: RegistroDiarioFila[]): DiaDiario[] {
  const dias = new Map<string, DiaDiario>();
  for (const f of filas) {
    const dia = dias.get(f.fecha) ?? { fecha: f.fecha, consumoLb: null, tipos: [], agua: null, tempMin: null, tempMax: null, obs: [] };
    const consumo = num(f.consumo_alimento_lb);
    if (consumo !== null) {
      dia.consumoLb = (dia.consumoLb ?? 0) + consumo;
      const tipo = f.tipo_alimento || "Sin tipo";
      const existente = dia.tipos.find((t) => t.tipo === tipo);
      if (existente) existente.lb += consumo;
      else dia.tipos.push({ tipo, lb: consumo });
    }
    const agua = num(f.agua);
    if (agua !== null) dia.agua = (dia.agua ?? 0) + agua;
    const tmin = num(f.temp_min_c);
    const tmax = num(f.temp_max_c);
    if (tmin !== null) dia.tempMin = dia.tempMin === null ? tmin : Math.min(dia.tempMin, tmin);
    if (tmax !== null) dia.tempMax = dia.tempMax === null ? tmax : Math.max(dia.tempMax, tmax);
    if (f.obs && !dia.obs.includes(f.obs)) dia.obs.push(f.obs);
    dias.set(f.fecha, dia);
  }
  return [...dias.values()].sort((a, b) => b.fecha.localeCompare(a.fecha));
}

// "100.00 lb (Preinicial 50.00 + Finalizador 50.00)"
export function textoConsumo(dia: DiaDiario): string {
  if (dia.consumoLb === null) return "Sin dato";
  const total = `${dia.consumoLb.toFixed(2)} lb (${Math.round(dia.consumoLb * 453.59237).toLocaleString("es-SV")} g)`;
  if (dia.tipos.length <= 1) return dia.tipos[0] ? `${total} · ${dia.tipos[0].tipo}` : total;
  return `${total} · mezcla: ${dia.tipos.map((t) => `${t.tipo} ${t.lb.toFixed(2)} lb`).join(" + ")}`;
}
