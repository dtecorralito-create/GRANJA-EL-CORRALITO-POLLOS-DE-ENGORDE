export type IngresoExtra = {
  id_ingreso: string;
  id_lote: string;
  fecha: string;
  tipo: "Menudencia" | "Gallinaza" | "Envío" | "Otros";
  estado?: "Progreso" | "Autorizado";
  descripcion: string | null;
  cliente: string | null;
  cantidad: number | null;
  unidad: string | null;
  precio_unit: number | null;
  total: number;
  forma_pago: string;
  pagado: boolean;
  num_factura: string | null;
  obs: string | null;
  id_operacion: string;
  created_by: string;
  created_at: string;
};

export type IngresoExtraPorLote = { id_lote: string; total_ingresos_extra: number; por_cobrar: number };
