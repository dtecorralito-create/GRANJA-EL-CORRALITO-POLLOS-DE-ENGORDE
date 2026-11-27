import Link from "next/link";
import { Tarjeta } from "@/components/ui";
export default async function Gestion({ params }: { params: Promise<{ id: string }> }) { const { id: raw } = await params; const id = encodeURIComponent(decodeURIComponent(raw)); const base = `/lotes/${id}`; return <main className="panel"><h1>Gestión del lote</h1><p>Resumen, bodega e informes del lote.</p><div className="rejilla-accesos"><Link className="acceso-grande" href={`${base}/resumen`}><span>??</span><strong>Resumen del lote</strong><span>›</span></Link><Link className="acceso-grande" href={`${base}/alimento`}><span>??</span><strong>Bodega y alimento</strong><span>›</span></Link><Tarjeta><h2>Reportes</h2><p>Próximamente</p></Tarjeta></div></main>; }

