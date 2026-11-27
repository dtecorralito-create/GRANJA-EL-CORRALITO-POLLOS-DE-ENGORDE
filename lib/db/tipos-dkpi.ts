import type { EstadoDkpi } from "@/lib/dkpi-calculos";

export type VentaKpi = {
  fecha: string;
  aves: number;
  pesoClienteLb: number;
  pesoVivoLb: number | null;
  real: boolean;
  ingreso: number;
  precioLb: number;
};

export type IndicadorKpi = {
  nombre: string;
  valor: number | null;
  unidad: string;
  estado: EstadoDkpi;
};

export type PuntoBiomasa = {
  fecha: string;
  edad: number;
  peso: number;
  esperado: number | null;
  biomasa: number;
};

export type ComponenteScore = {
  clave: string;
  nombre: string;
  puntos: number;
  peso: number;
  aporte: number;
  mejora: string;
};
