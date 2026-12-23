import { cookies } from "next/headers";
import EditorApariencia from "@/components/apariencia/EditorApariencia";
import { exigirUsuario } from "@/lib/auth";
import { leerApariencia, tamanoLetraValido } from "@/lib/tema";

export const metadata = { title: "Apariencia" };

// Los colores los cambia solo el superadministrador; el tamaño de letra, cada quien en su equipo.
export default async function PaginaApariencia() {
  const { supabase, perfil } = await exigirUsuario();
  const esSuper = Boolean((perfil as { es_super?: boolean }).es_super);
  const { data } = await supabase.from("apariencia").select("fondo,principal").maybeSingle();
  const letra = tamanoLetraValido((await cookies()).get("letra")?.value);
  return <main className="panel">
    <header className="encabezado-pagina"><div><h1>Apariencia</h1><p>{esSuper ? "Colores para todos y tamaño de letra de este equipo." : "Tamaño de letra de este equipo."}</p></div></header>
    <EditorApariencia esSuper={esSuper} publicada={leerApariencia(data)} letraInicial={letra} />
  </main>;
}
