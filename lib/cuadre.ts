// Cuadre por lote: lo que debe haber según los registros contra lo que se contó.

export type FilaCuadre = { id: string; id_lote: string; parte: "Aves" | "Dinero"; esperado: number; contado: number; diferencia: number; obs: string | null; created_at: string; nombre: string | null };
export type EstadoCuadre = "Por cuadrar" | "Cuadrado" | "Descuadre";
export type VentaCuadre = { id_lote: string; estado_venta: string; aves_vendidas: number | null; ingreso_usd?: number | null; saldo_usd?: number | null };

const centavos = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const sumar = <T,>(filas: T[], valor: (f: T) => unknown) => filas.reduce((s, f) => s + (Number(valor(f)) || 0), 0);

// Solo cuentan las ventas autorizadas; las que faltan por autorizar se informan aparte y las anuladas no aparecen.
export function dineroDelLote(ventas: VentaCuadre[], idLote: string) {
  const delLote = ventas.filter((v) => v.id_lote === idLote);
  const autorizadas = delLote.filter((v) => v.estado_venta === "Autorizada"), pendientes = delLote.filter((v) => v.estado_venta === "Progreso");
  const vendido = centavos(sumar(autorizadas, (v) => v.ingreso_usd)), deben = centavos(sumar(autorizadas, (v) => v.saldo_usd));
  return { vendido, deben, cobrado: centavos(vendido - deben), porAutorizar: { ventas: pendientes.length, aves: sumar(pendientes, (v) => v.aves_vendidas), monto: centavos(sumar(pendientes, (v) => v.ingreso_usd)) } };
}

// Un conteo solo vale mientras lo esperado siga igual: si hubo ventas, bajas o cobros después, toca cuadrar otra vez.
export function estadoParte(esperadoHoy: number, ultimo: Pick<FilaCuadre, "esperado" | "diferencia"> | undefined): EstadoCuadre {
  if (!ultimo || centavos(Number(ultimo.esperado)) !== centavos(esperadoHoy)) return "Por cuadrar";
  return centavos(Number(ultimo.diferencia)) === 0 ? "Cuadrado" : "Descuadre";
}

export function estadoGeneral(partes: EstadoCuadre[]): EstadoCuadre {
  return partes.includes("Descuadre") ? "Descuadre" : partes.length > 0 && partes.every((p) => p === "Cuadrado") ? "Cuadrado" : "Por cuadrar";
}

const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function textoDiferencia(parte: "Aves" | "Dinero", diferencia: number): string {
  const d = centavos(diferencia), n = Math.abs(d);
  if (d === 0) return "Cuadra";
  if (parte === "Dinero") return `${d < 0 ? "Faltan" : "Sobran"} ${usd(n)}`;
  return `${d < 0 ? "Falta" : "Sobra"}${n === 1 ? "" : "n"} ${n.toLocaleString("en-US")} ${n === 1 ? "ave" : "aves"}`;
}

// Lee lo que se escribe a mano: "1,944.55", "1944.55" o "12,5". null = vacío; NaN = no se entiende.
export function leerMonto(texto: string): number | null {
  const t = texto.replace(/[$\s]/g, "");
  if (!t) return null;
  const limpio = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(t) ? t.replace(/,/g, "") : t.replace(",", ".");
  return /^\d+(\.\d{1,2})?$/.test(limpio) ? Number(limpio) : NaN;
}

export function leerAves(texto: string): number | null {
  const t = texto.replace(/\s/g, "");
  if (!t) return null;
  return /^\d+$/.test(t) || /^\d{1,3}(,\d{3})+$/.test(t) ? Number(t.replace(/,/g, "")) : NaN;
}
