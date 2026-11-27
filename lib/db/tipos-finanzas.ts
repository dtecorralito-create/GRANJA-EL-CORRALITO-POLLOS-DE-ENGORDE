export type CapitalMovimiento = {
  id: string;
  fecha: string;
  tipo: string;
  monto: number;
  concepto: string;
  obs: string | null;
  id_operacion: string;
  created_by: string;
  created_at: string;
};

export type MovimientoCaja = {
  fecha: string;
  id_lote: string | null;
  tipo: "Ingreso" | "Egreso";
  categoria: string;
  concepto: string;
  monto: number;
};
