import type { Metadata } from "next";
import MarcoTelefono from "@/components/MarcoTelefono";
import "./globals.css";

export const metadata: Metadata = {
  title: "Granja El Corralito",
  description: "Pollos de engorde",
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>
        <MarcoTelefono>{children}</MarcoTelefono>
      </body>
    </html>
  );
}
