import type { Metadata } from "next";
import { cookies } from "next/headers";
import MarcoTelefono from "@/components/MarcoTelefono";
import "./globals.css";
import AppShell from "@/components/layout/AppShell";
import { obtenerPerfil } from "@/lib/auth";
import { edadLote, hoyGranja } from "@/lib/lotes";
import { cssTema, leerApariencia, tamanoLetraValido } from "@/lib/tema";

export const metadata: Metadata = {
  title: "Granja El Corralito",
  description: "Pollos de engorde",
  manifest: "/manifest.webmanifest",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { perfil, supabase } = await obtenerPerfil();
  const [{ data: lotes }, { data: apariencia }] = perfil
    ? await Promise.all([supabase.from("v_lotes").select("id_lote,galpon,fecha_ingreso,dias_objetivo").eq("estado", "Activo").order("fecha_ingreso", { ascending: true }), supabase.from("apariencia").select("fondo,principal").maybeSingle()])
    : [{ data: null }, { data: null }];
  const letra = tamanoLetraValido((await cookies()).get("letra")?.value);
  const hoy = hoyGranja();
  const lotesActivos = (lotes ?? []).map((lote) => ({ id: lote.id_lote, galpon: lote.galpon ?? null, dia: edadLote(lote.fecha_ingreso, hoy), diasObjetivo: lote.dias_objetivo ?? 45 }));
  return (
    <html lang="es" style={{ fontSize: `${letra}%` }} suppressHydrationWarning>
      <head>
        {/* cssTema solo acepta colores #rrggbb: nunca llega texto libre al estilo. */}
        <style id="tema-granja" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: cssTema(leerApariencia(apariencia)) }} />
      </head>
      <body>
        <MarcoTelefono>{perfil ? <AppShell admin={perfil.rol === "admin"} esSuper={Boolean(perfil.es_super)} nombre={perfil.nombre} rol={perfil.rol} lotesActivos={lotesActivos}>{children}</AppShell> : children}</MarcoTelefono>
      </body>
    </html>
  );
}
