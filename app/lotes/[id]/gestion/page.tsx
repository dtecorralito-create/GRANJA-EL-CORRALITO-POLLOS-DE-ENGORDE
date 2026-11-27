import Link from "next/link";
import { Archive, ChartNoAxesCombined, ClipboardList, FileText } from "lucide-react";
import { exigirUsuario } from "@/lib/auth";

export default async function Gestion({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const { supabase } = await exigirUsuario();
  const id = decodeURIComponent(raw);
  const { data: lote } = await supabase.from("v_lotes").select("id_lote").eq("id_lote", id).maybeSingle();
  const base = `/lotes/${encodeURIComponent(id)}`;
  const accesos = [
    { titulo: "Resumen", detalle: "Indicadores productivos y curva de peso", href: `${base}/resumen`, Icon: ChartNoAxesCombined },
    { titulo: "Bodega", detalle: "Compras, existencias y alimento del lote", href: `${base}/alimento`, Icon: Archive },
    { titulo: "Registros del lote", detalle: "Consulta los movimientos registrados", href: `/registros?lote=${encodeURIComponent(id)}`, Icon: ClipboardList },
    { titulo: "Cierre del lote", detalle: "Resumen final, cerrar o reabrir (admin)", href: `${base}/cierre`, Icon: FileText },
  ];
  return <main className="space-y-5 p-4 sm:p-6">
    <div><h1 className="text-xl font-semibold text-slate-950">Gestión</h1><p className="mt-1 text-sm text-slate-600">Resumen y herramientas de seguimiento del lote.</p></div>
    {!lote ? <p role="alert" className="tarjeta p-4 text-sm text-rose-800">No se encontró el lote solicitado.</p> : <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {accesos.map(({ titulo, detalle, href, Icon }) => <Link key={titulo} href={href} className="tarjeta flex min-h-32 flex-col justify-between p-4 transition hover:-translate-y-0.5 hover:bg-white"><Icon size={21} className="text-teal-700"/><span><strong className="block text-sm text-slate-900">{titulo}</strong><span className="mt-1 block text-sm text-slate-600">{detalle}</span></span></Link>)}
      <Link href={`${base}/reportes`} className="tarjeta flex min-h-32 flex-col justify-between p-4 transition hover:-translate-y-0.5 hover:bg-white"><FileText size={21} className="text-teal-700"/><span><strong className="block text-sm text-slate-900">Reportes</strong><span className="mt-1 block text-sm text-slate-600">Informes y descargas del lote</span></span></Link>
    </div>}
  </main>;
}

