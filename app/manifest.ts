import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Granja El Corralito - Pollos de engorde",
    short_name: "El Corralito",
    start_url: "/",
    display: "standalone",
    theme_color: "#14532d",
    background_color: "#f4f7f3",
    icons: [{ src: "/icono.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
