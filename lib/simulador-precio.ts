// Simulador de precio de venta: ¿el precio por libra que voy a cobrar deja ganancia?
// El costo se mide por libra de pollo VIVO; el cliente paga por la libra que ve en su báscula,
// que es menor por la merma (ayuno y aliñado): libras cliente = libras vivas × rendimiento %.

export type EntradaSimulador = {
  precioLb: number; // precio por libra que cobro
  pollos: number;
  pesoVivoLb: number; // peso promedio por ave (vivo)
  costoLbVivo: number; // lo que me cuesta cada libra viva
  rendimientoPct: number; // % de peso que llega a la báscula del cliente (100 = sin merma)
  margenObjetivoPct: number; // ganancia que quiero sobre el costo
};

export type ResultadoSimulador = {
  lbVivas: number;
  lbCliente: number;
  ingreso: number;
  costo: number;
  ganancia: number;
  margenPct: number; // ganancia ÷ costo
  gananciaPorPollo: number;
  precioEquilibrio: number; // por libra cliente: no gano ni pierdo
  precioRecomendado: number; // por libra cliente: con mi margen objetivo
  nivel: "pierde" | "poco" | "bueno" | "sin-datos";
  mensaje: string;
};

const r2 = (n: number) => Math.round(n * 100) / 100;

export function simularPrecio(e: EntradaSimulador): ResultadoSimulador {
  const rend = e.rendimientoPct > 0 && e.rendimientoPct <= 150 ? e.rendimientoPct / 100 : 1;
  const lbVivas = Math.max(0, e.pollos) * Math.max(0, e.pesoVivoLb);
  const lbCliente = lbVivas * rend;
  const ingreso = lbCliente * Math.max(0, e.precioLb);
  const costo = lbVivas * Math.max(0, e.costoLbVivo);
  const ganancia = ingreso - costo;
  const precioEquilibrio = rend ? e.costoLbVivo / rend : 0;
  const precioRecomendado = precioEquilibrio * (1 + Math.max(0, e.margenObjetivoPct) / 100);
  const margenPct = costo ? (ganancia / costo) * 100 : 0;
  const base = {
    lbVivas: r2(lbVivas), lbCliente: r2(lbCliente), ingreso: r2(ingreso), costo: r2(costo), ganancia: r2(ganancia),
    margenPct: r2(margenPct), gananciaPorPollo: e.pollos > 0 ? r2(ganancia / e.pollos) : 0,
    precioEquilibrio: r2(precioEquilibrio), precioRecomendado: r2(precioRecomendado),
  };
  if (!(e.pollos > 0) || !(e.pesoVivoLb > 0) || !(e.costoLbVivo > 0) || !(e.precioLb > 0)) {
    return { ...base, nivel: "sin-datos", mensaje: "Escribe el precio y los pollos. El lote necesita al menos un pesaje y costos registrados." };
  }
  if (e.precioLb < precioEquilibrio) {
    return { ...base, nivel: "pierde", mensaje: `Con este precio PIERDES $${Math.abs(base.ganancia).toFixed(2)}. Para no perder cobra al menos $${base.precioEquilibrio.toFixed(2)}/lb; para ganar tu ${e.margenObjetivoPct}% cobra $${base.precioRecomendado.toFixed(2)}/lb.` };
  }
  if (e.precioLb < precioRecomendado) {
    return { ...base, nivel: "poco", mensaje: `Ganas $${base.ganancia.toFixed(2)} (${base.margenPct.toFixed(1)}%), menos que tu objetivo de ${e.margenObjetivoPct}%. Precio recomendado: $${base.precioRecomendado.toFixed(2)}/lb.` };
  }
  return { ...base, nivel: "bueno", mensaje: `Buen precio: ganas $${base.ganancia.toFixed(2)} (${base.margenPct.toFixed(1)}%), $${base.gananciaPorPollo.toFixed(2)} por pollo.` };
}
