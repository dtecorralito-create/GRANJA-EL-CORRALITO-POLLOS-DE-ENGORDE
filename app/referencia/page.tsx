import { redirect } from "next/navigation";
import { EditorReferencia } from "@/components/alimento/EditorReferencia";
import { exigirUsuario } from "@/lib/auth";
import { acumularConsumoReferencia, type FilaCurvaDalim } from "@/lib/dalim-calculos";

export default async function Referencia() {
  const { perfil, supabase } = await exigirUsuario();
  if (perfil.rol !== "admin") redirect("/?error=sin_permiso");
  const [{ data, error }, { data: lotes }] = await Promise.all([
    supabase.from("tabla_referencia").select("genetica,edad_dias,peso_lb,consumo_dia_lb,consumo_acum_lb").order("genetica").order("edad_dias"),
    supabase.from("lotes").select("genetica"),
  ]);
  if (error) throw new Error("No se pudo leer la tabla de referencia.");
  const filas = acumularConsumoReferencia((data ?? []) as FilaCurvaDalim[]);
  const geneticas = [...new Set(["ESTANDAR", ...filas.map((fila) => fila.genetica), ...(lotes ?? []).map((lote) => lote.genetica)])];
  const opciones = geneticas;
  return <main className="contenido space-y-4"><header><h1>Tabla de referencia</h1><p>Edita la curva por genética. Los consumos diarios se escriben en gramos por ave.</p></header>{filas.length === 0 && <p role="alert" className="tarjeta">No hay curvas cargadas. Restaura la curva inicial para empezar.</p>}<EditorReferencia geneticaInicial={opciones[0]} geneticas={opciones} filas={filas} /></main>;
}
