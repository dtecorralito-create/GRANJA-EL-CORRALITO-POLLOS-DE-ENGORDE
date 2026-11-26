"use client";
import { useEffect, useState } from "react";
export default function MarcoTelefono({
  children,
}: {
  children: React.ReactNode;
}) {
  const [marco, setMarco] = useState(false);
  useEffect(() => {
    const revisar = () =>
      setMarco(
        process.env.NODE_ENV === "development" && window.innerWidth > 768,
      );
    revisar();
    window.addEventListener("resize", revisar);
    return () => window.removeEventListener("resize", revisar);
  }, []);
  return marco ? (
    <div className="telefono-fondo">
      <div className="telefono">
        <div className="isla" />
        <div className="telefono-contenido">{children}</div>
      </div>
    </div>
  ) : (
    <>{children}</>
  );
}
