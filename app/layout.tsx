import type { Metadata } from "next";
import MarcoTelefono from "@/components/MarcoTelefono";
import "./globals.css";
import AppShell from "@/components/layout/AppShell";
import { obtenerPerfil } from "@/lib/auth";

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
  const { perfil } = await obtenerPerfil();
  return (
    <html lang="es">
      <body>
        <MarcoTelefono>{perfil ? <AppShell admin={perfil.rol === "admin"}>{children}</AppShell> : children}</MarcoTelefono>
      </body>
    </html>
  );
}
