export type GastoCompartido = { id_gasto_compartido: string; fecha: string; categoria: string; descripcion: string | null; monto: number; proveedor: string | null; num_factura: string | null; estado: string; created_by: string; created_at: string };
export type RepartoGasto = { id_gasto_compartido: string; id_lote: string; monto: number; porcentaje: number };
export type GastoConReparto = { id_gasto: string; id_lote: string; id_gasto_compartido: string | null; fecha: string; categoria: string; descripcion: string | null; monto: number; estado: string; num_factura: string | null; cantidad: number | null; unidad: string | null; precio_unit: number | null; proveedor: string | null; obs: string | null; created_by: string; created_at: string };

