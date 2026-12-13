// Simulador de precio de venta: ¿el precio por libra que voy a cobrar deja ganancia?
// El costo se mide por libra de pollo VIVO e incluye TODO lo invertido en el lote (pollitos, alimento,
// sanidad y todas las categorías de gastos, propios y compartidos). El cliente paga por la libra que ve
// en su báscula, que es menor por la merma: libras cliente = libras vivas × rendimiento %.

export const MARGENES_REFERENCIA = [20, 30, 40] as const;

export type EntradaSimulador = {
  precioLb: number; // precio por libra que cobro
  pollos: number;
  pesoVivoLb: number; // peso promedio por ave (vivo)
  costoLbVivo: number; // lo que me cuesta cada libra viva
  rendimientoPct: number; // % de peso que llega a la báscula del cliente (100 = sin merma)
};

export type Nivel = "pierde" | "poco" | "bueno" | "muy-bueno" | "excelente" | "sin-datos";

export type ResultadoSimulador = {
  lbVivas: number;
  lbCliente: number;
  ingreso: number;
  costo: number;
  ganancia: number;
  margenPct: number; // ganancia ÷ costo
  gananciaPorPollo: number;
  precioEquilibrio: number; // por libra cliente: no gano ni pierdo
  referencias: { margen: number; precio: number; ganancia: number; cumple: boolean }[];
  nivel: Nivel;
  titulo: string;
  conviene: "Sí conviene" | "Conviene con cuidado" | "No conviene" | "";
  analisis: string[];
};

const r2 = (n: number) => Math.round(n * 100) / 100;
const usd = (n: number) => `$${n.toFixed(2)}`;

export function simularPrecio(e: EntradaSimulador): ResultadoSimulador {
  const rend = e.rendimientoPct > 0 && e.rendimientoPct <= 150 ? e.rendimientoPct / 100 : 1;
  const lbVivas = Math.max(0, e.pollos) * Math.max(0, e.pesoVivoLb);
  const lbCliente = lbVivas * rend;
  const ingreso = lbCliente * Math.max(0, e.precioLb);
  const costo = lbVivas * Math.max(0, e.costoLbVivo);
  const ganancia = ingreso - costo;
  const precioEquilibrio = e.costoLbVivo / rend;
  const margenPct = costo ? (ganancia / costo) * 100 : 0;
  const referencias = MARGENES_REFERENCIA.map((m) => {
    const precio = r2(precioEquilibrio * (1 + m / 100));
    return { margen: m, precio, ganancia: r2(lbCliente * precio - costo), cumple: e.precioLb >= precio };
  });
  const base = {
    lbVivas: r2(lbVivas), lbCliente: r2(lbCliente), ingreso: r2(ingreso), costo: r2(costo), ganancia: r2(ganancia),
    margenPct: r2(margenPct), gananciaPorPollo: e.pollos > 0 ? r2(ganancia / e.pollos) : 0,
    precioEquilibrio: r2(precioEquilibrio), referencias,
  };
  if (!(e.pollos > 0) || !(e.pesoVivoLb > 0) || !(e.costoLbVivo > 0) || !(e.precioLb > 0)) {
    return { ...base, nivel: "sin-datos", titulo: "Faltan datos", conviene: "", analisis: ["Escribe el precio y los pollos. El lote necesita al menos un pesaje (o curva) y costos registrados."] };
  }
  const [p20, p30, p40] = referencias.map((r) => r.precio);
  const analisis: string[] = [];
  let nivel: Nivel;
  let titulo: string;
  let conviene: ResultadoSimulador["conviene"];
  if (e.precioLb < base.precioEquilibrio) {
    nivel = "pierde"; titulo = "Mal precio: pierdes dinero"; conviene = "No conviene";
    analisis.push(`Cada libra te cuesta ${usd(base.precioEquilibrio)} (en la báscula del cliente) y la vendes a ${usd(e.precioLb)}: pierdes ${usd(Math.abs(base.ganancia))} en esta venta.`);
    analisis.push(`Para no perder cobra al menos ${usd(base.precioEquilibrio)}/lb; lo sano es ${usd(p20)}/lb o más (20 % de ganancia).`);
  } else if (e.precioLb < p20) {
    nivel = "poco"; titulo = "Precio bajo: ganas muy poco"; conviene = "Conviene con cuidado";
    analisis.push(`Ganas ${usd(base.ganancia)} (${base.margenPct.toFixed(1)} %), menos del 20 % mínimo recomendado.`);
    analisis.push(`Solo conviene si necesitas vender rápido (aves pesadas, falta de espacio o efectivo). Si puedes, sube a ${usd(p20)}/lb.`);
  } else if (e.precioLb < p30) {
    nivel = "bueno"; titulo = "Buen precio"; conviene = "Sí conviene";
    analisis.push(`Ganas ${usd(base.ganancia)} (${base.margenPct.toFixed(1)} %), dentro del rango sano de 20–30 %.`);
    analisis.push(`Si el cliente compra poco o paga de contado, puedes intentar ${usd(p30)}/lb (30 %).`);
  } else if (e.precioLb < p40) {
    nivel = "muy-bueno"; titulo = "Muy buen precio"; conviene = "Sí conviene";
    analisis.push(`Ganas ${usd(base.ganancia)} (${base.margenPct.toFixed(1)} %), entre 30 y 40 %.`);
  } else {
    nivel = "excelente"; titulo = "Excelente precio"; conviene = "Sí conviene";
    analisis.push(`Ganas ${usd(base.ganancia)} (${base.margenPct.toFixed(1)} %), 40 % o más.`);
    analisis.push("Revisa que el precio siga siendo competitivo para no perder clientes.");
  }
  analisis.push(`Ganancia por pollo: ${usd(base.gananciaPorPollo)}.`);
  return { ...base, nivel, titulo, conviene, analisis };
}
