import { exigirUsuario } from "@/lib/auth";

// Las secciones de Control se eligen en la pantalla de accesos del lote (y en el menú lateral de la computadora).
export default async function LayoutControl({ children }: { children: React.ReactNode }) {
  await exigirUsuario();
  return <>{children}</>;
}
