import type { Metadata } from "next";
import MarcoTelefono from "@/components/MarcoTelefono";
import "./globals.css";
import AppShell from "@/components/layout/AppShell";
import { obtenerPerfil } from "@/lib/auth";
import { edadLote, hoyGranja } from "@/lib/lotes";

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
  const { data: lote } = perfil
    ? await supabase.from("v_lotes").select("id_lote,fecha_ingreso,dias_objetivo,estado").eq("estado", "Activo").order("fecha_ingreso", { ascending: true }).limit(1).maybeSingle()
    : { data: null };
  const loteActivo = lote ? { id: lote.id_lote, dia: edadLote(lote.fecha_ingreso, hoyGranja()), diasObjetivo: lote.dias_objetivo ?? 45 } : null;
  return (
    <html lang="es">
      <body>
        <MarcoTelefono>{perfil ? <AppShell admin={perfil.rol === "admin"} esSuper={Boolean(perfil.es_super)} nombre={perfil.nombre} rol={perfil.rol} loteActivo={loteActivo}>{children}</AppShell> : children}</MarcoTelefono>
      </body>
    </html>
  );
}
