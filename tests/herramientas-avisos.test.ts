import { describe, expect, it } from "vitest";
import { generarAvisos } from "@/lib/herramientas-avisos";

describe("generarAvisos", () => {
  it("avisa sacrificio cercano, pesaje pendiente, tratamientos y retiro vigente", () => {
    const avisos = generarAvisos({ hoy: "2026-11-27", lotes: [{ id: "L1", fechaSacrificio: "2026-11-28", vivos: 200 }], bajasHoy: [], pesajes: [], tratamientosHoy: [{ id_lote: "L1", producto: "Vitamina" }], retiros: [{ id_lote: "L1", producto: "Medicamento", fecha_fin_retiro: "2026-11-30" }], saldoAlimentoLb: 1000, consumoDiarioLb: 50 });
    expect(avisos.map((aviso) => aviso.id)).toEqual(["retiro-L1-Medicamento", "pesaje-L1", "sacrificio-L1", "tratamiento-L1-Vitamina"]);
  });
  it("calcula mortalidad alta con el umbral mínimo establecido", () => {
    const avisos = generarAvisos({ hoy: "2026-11-27", lotes: [{ id: "L1", fechaSacrificio: "2026-12-20", vivos: 1000 }], bajasHoy: [{ id_lote: "L1", cantidad: 6 }], pesajes: [{ id_lote: "L1", fecha: "2026-11-24" }], tratamientosHoy: [], retiros: [], saldoAlimentoLb: 1000, consumoDiarioLb: 50 });
    expect(avisos.some((aviso) => aviso.id === "mortalidad-L1" && aviso.prioridad === "alta")).toBe(true);
  });
  it("incluye cobros solo cuando son enviados por la capa autorizada", () => {
    const avisos = generarAvisos({ hoy: "2026-11-27", lotes: [], bajasHoy: [], pesajes: [], tratamientosHoy: [], retiros: [], saldoAlimentoLb: 0, consumoDiarioLb: 0, cobrosPendientes: [{ id_lote: "L1", id_venta: "V1", saldo: 12.5 }] });
    expect(avisos[0]).toMatchObject({ id: "cobro-V1", detalle: "Hay un saldo por cobrar de $12.50." });
  });
  it("no muestra aviso de bodega con saldo suficiente", () => {
    const avisos = generarAvisos({ hoy: "2026-11-27", lotes: [], bajasHoy: [], pesajes: [], tratamientosHoy: [], retiros: [], saldoAlimentoLb: 500, consumoDiarioLb: 50 });
    expect(avisos).toEqual([]);
  });
});
