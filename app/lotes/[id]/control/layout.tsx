import { exigirUsuario } from "@/lib/auth";
import { PestanasControl } from "@/components/ui";
export default async function LayoutControl({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
 const { id } = await params; await exigirUsuario();
 return <><PestanasControl id={decodeURIComponent(id)}  />{children}</>;
}

