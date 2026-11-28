import { exigirUsuario } from "@/lib/auth";
import { PestanasControl } from "@/components/ui";

export default async function LayoutControl({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirUsuario();
  // En el celular las secciones de Control se eligen en la pantalla de accesos del lote.
  return (
    <>
      <div className="hidden lg:block"><PestanasControl id={decodeURIComponent(id)} /></div>
      {children}
    </>
  );
}
