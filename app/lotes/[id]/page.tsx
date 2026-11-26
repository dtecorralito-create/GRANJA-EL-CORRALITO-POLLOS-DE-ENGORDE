import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { TarjetaLote } from "@/components/TarjetaLote";
import { Navegacion, Pestanas, Tarjeta } from "@/components/ui";
import Link from "next/link";
export default async function Lote({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, perfil } = await exigirUsuario();
  const { id } = await params;
  const { data: lote } = await supabase.from("v_lotes").select("*").eq("id_lote", decodeURIComponent(id)).maybeSingle();
  if (!lote) notFound();
  return <><main className="panel"><header className="encabezado-pagina"><div><span className="estado-etiqueta">Ficha del lote</span><h1>{lote.id_lote}</h1></div>{perfil.rol === "admin" && lote.estado === "Activo" && <Link className="boton boton-secundario" href={`/lotes/${encodeURIComponent(id)}/editar`}>Editar lote</Link>}</header>
    <Pestanas activa="Ficha" enlaces={[{ nombre: "Ficha", href: `/lotes/${encodeURIComponent(id)}` }, { nombre: "Control", href: `/lotes/${encodeURIComponent(id)}/control` }, { nombre: "Alimento", href: `/lotes/${encodeURIComponent(id)}/alimento` }, { nombre: "Resumen", href: `/lotes/${encodeURIComponent(id)}/resumen` }, { nombre: "Ventas", href: `/lotes/${encodeURIComponent(id)}/ventas` }, { nombre: "Gastos", href: `/lotes/${encodeURIComponent(id)}/gastos` }]} />
    <div className="rejilla-tarjetas"><TarjetaLote lote={lote} hoy={hoyGranja()} grande /><Tarjeta><h2>Datos del lote</h2><dl className="detalle-lista"><div><dt>Genética</dt><dd>{lote.genetica}</dd></div><div><dt>Fecha de ingreso</dt><dd>{new Date(`${lote.fecha_ingreso}T00:00:00`).toLocaleDateString("es-EC")}</dd></div><div><dt>Aves iniciales</dt><dd>{lote.aves_iniciales.toLocaleString("es-EC")}</dd></div><div><dt>Galpón</dt><dd>{lote.galpon || "Sin asignar"}</dd></div><div><dt>Área</dt><dd>{lote.area_m2 == null ? "—" : `${lote.area_m2} m²`}</dd></div><div><dt>Proveedor</dt><dd>{lote.proveedor || "—"}</dd></div><div><dt>Peso inicial</dt><dd>{lote.peso_inicial_lb == null ? "—" : `${lote.peso_inicial_lb} lb (${Math.round(lote.peso_inicial_lb * 453.59237)} g)`}</dd></div><div><dt>Observación</dt><dd>{lote.obs || "—"}</dd></div>{perfil.rol === "admin" && <div><dt>Costo de pollitos</dt><dd>${Number(lote.costo_pollito_total ?? 0).toFixed(2)}</dd></div>}</dl></Tarjeta></div>
  </main><Navegacion actual="Lotes" /></>;
}
