import { redirect } from "next/navigation";
import { ParametrosEditor } from "@/components/parametros/ParametrosEditor";
import { exigirUsuario } from "@/lib/auth";
import { VALORES_PREDETERMINADOS } from "@/lib/parametros-reglas";
import type { ParametroOperativo } from "@/lib/db/tipos-parametros";

export default async function PaginaParametros() {
  const { supabase } = await exigirUsuario("admin");
  const { data, error } = await supabase.from("parametros").select("nombre,valor,valor_texto").order("nombre");
  if (error) redirect("/?error=parametros");
  const filas = (data ?? []) as ParametroOperativo[];
  const nombres = Object.keys(VALORES_PREDETERMINADOS);
  const parametros = nombres.map((nombre) => filas.find((fila) => fila.nombre === nombre) ?? { nombre, valor: VALORES_PREDETERMINADOS[nombre], valor_texto: null });
  return <ParametrosEditor iniciales={parametros} />;
}
