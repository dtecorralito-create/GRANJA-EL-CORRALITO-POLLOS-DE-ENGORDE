// Colores de la app elegidos por el superadministrador.
// Con solo el fondo y el color principal se calculan los demás, siempre legibles (contraste mínimo 4.5).

export type Apariencia = { fondo: string; principal: string };

export const TEMAS: ({ nombre: string } & Apariencia)[] = [
  { nombre: "Corral", fondo: "#eef2ea", principal: "#0b7a4b" },
  { nombre: "Maíz", fondo: "#fbf0cf", principal: "#8a4b00" },
  { nombre: "Cielo", fondo: "#e3eef8", principal: "#1559a8" },
  { nombre: "Teja", fondo: "#f6e6df", principal: "#a63d1f" },
  { nombre: "Blanco", fondo: "#ffffff", principal: "#1f2a37" },
  { nombre: "Noche", fondo: "#141a17", principal: "#5fcf97" },
];

export const TAMANOS_LETRA = [
  { valor: "100", nombre: "Normal" },
  { valor: "112", nombre: "Grande" },
  { valor: "125", nombre: "Muy grande" },
] as const;

export function tamanoLetraValido(valor: string | undefined) {
  return TAMANOS_LETRA.some((t) => t.valor === valor) ? valor! : "100";
}

export const esColor = (valor: unknown): valor is string => typeof valor === "string" && /^#[0-9a-f]{6}$/i.test(valor);

export function leerApariencia(fila: { fondo?: unknown; principal?: unknown } | null | undefined): Apariencia | null {
  return fila && esColor(fila.fondo) && esColor(fila.principal) ? { fondo: fila.fondo, principal: fila.principal } : null;
}

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mezclar = (a: string, b: string, t: number) => {
  const otro = rgb(b);
  return `#${rgb(a).map((v, i) => Math.round(v + (otro[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
};
const luminancia = (h: string) => {
  const [r, g, b] = rgb(h).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contraste = (a: string, b: string) => {
  const x = luminancia(a), y = luminancia(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const textoSobre = (f: string) => (contraste(f, "#ffffff") >= contraste(f, "#000000") ? "#ffffff" : "#000000");

// Semáforos: [suave 50, suave 100, borde 200, tono medio, texto 700, texto 900]. No cambian de significado con el tema.
const ESTADOS: Record<string, [string, string, string, string, string, string]> = {
  green: ["#f0fdf4", "#dcfce7", "#b9f8cf", "#22c55e", "#15803d", "#14532d"],
  red: ["#fef2f2", "#fee2e2", "#fecaca", "#ef4444", "#b91c1c", "#7f1d1d"],
  rose: ["#fff1f2", "#ffe4e6", "#fecdd3", "#f43f5e", "#be123c", "#881337"],
  amber: ["#fffbeb", "#fef3c7", "#fde68a", "#f59e0b", "#b45309", "#78350f"],
  sky: ["#f0f9ff", "#e0f2fe", "#bae6fd", "#0ea5e9", "#0369a1", "#0c4a6e"],
  blue: ["#eff6ff", "#dbeafe", "#bfdbfe", "#3b82f6", "#1d4ed8", "#1e3a8a"],
  indigo: ["#eef2ff", "#e0e7ff", "#c7d2fe", "#6366f1", "#4338ca", "#312e81"],
};

export function esOscuro(fondo: string) {
  return textoSobre(fondo) === "#ffffff";
}

export function variablesTema({ fondo, principal }: Apariencia): Record<string, string> {
  const oscuro = esOscuro(fondo);
  const extremo = oscuro ? "#ffffff" : "#000000";
  // Texto que se lee sobre todos los fondos indicados: se acerca a blanco o negro hasta lograrlo.
  const legible = (color: string, fondos: string[]) => {
    let r = color;
    for (let t = 0.05; t < 1.01 && fondos.some((f) => contraste(r, f) < 4.5); t += 0.05) r = mezclar(color, extremo, Math.min(1, t));
    return r;
  };
  const tarjeta = !oscuro ? "#ffffff" : luminancia(fondo) < 0.05 ? mezclar(fondo, "#ffffff", 0.08) : mezclar(fondo, "#000000", 0.35);
  const base = oscuro ? "#f2f5f1" : "#1b2419";
  const gris50 = mezclar(tarjeta, base, 0.03), gris100 = mezclar(tarjeta, base, 0.06);
  const suave = mezclar(tarjeta, principal, 0.1), suave2 = mezclar(tarjeta, principal, 0.17);
  const superficies = [fondo, tarjeta, gris50, gris100];
  const tinta = legible(base, [...superficies, suave, suave2]);
  const tenue = legible(mezclar(tinta, tarjeta, 0.3), superficies);
  const marca = legible(principal, [...superficies, suave, suave2]);
  const marcaFuerte = legible(mezclar(marca, tinta, 0.4), [...superficies, suave, suave2]);
  const sobrePrincipal = textoSobre(principal);
  const linea = mezclar(tarjeta, tinta, 0.15), lineaFuerte = mezclar(tarjeta, tinta, 0.26);

  const v: Record<string, string> = {
    fondo, lienzo: fondo, "fondo-lote": fondo, background: fondo, foreground: tinta,
    superficie: tarjeta, card: tarjeta, popover: tarjeta, "card-foreground": tinta, "popover-foreground": tinta,
    texto: tinta, "texto-secundario": tenue, borde: linea, border: linea, input: lineaFuerte,
    primary: principal, "primary-foreground": sobrePrincipal, ring: marca,
    "primary-hover": mezclar(principal, sobrePrincipal === "#ffffff" ? "#000000" : "#ffffff", 0.14),
    esmeralda: principal, menta: principal, "menta-claro": suave,
    secondary: suave, "secondary-foreground": marca, accent: suave2, "accent-foreground": marca,
    muted: gris100, "muted-foreground": tenue,
  };
  const gris: Record<number, string> = {
    50: gris50, 100: gris100, 200: linea, 300: lineaFuerte, 400: mezclar(tarjeta, tinta, 0.45), 500: tenue, 600: tenue,
    700: legible(mezclar(tinta, tarjeta, 0.18), superficies), 800: legible(mezclar(tinta, tarjeta, 0.09), superficies), 900: tinta, 950: tinta,
  };
  const colorMarca: Record<number, string> = {
    50: suave, 100: suave2, 200: mezclar(tarjeta, principal, 0.35), 300: mezclar(tarjeta, principal, 0.5), 400: mezclar(tarjeta, principal, 0.7),
    500: mezclar(tarjeta, principal, 0.85), 600: principal, 700: marca, 800: marca, 900: marcaFuerte, 950: marcaFuerte,
  };
  for (const paso of Object.keys(gris).map(Number)) {
    v[`color-gray-${paso}`] = v[`color-slate-${paso}`] = gris[paso];
    v[`color-emerald-${paso}`] = v[`color-teal-${paso}`] = colorMarca[paso];
  }
  for (const [nombre, [s50, s100, s200, medio, t700, t900]] of Object.entries(ESTADOS)) {
    const f50 = oscuro ? mezclar(tarjeta, medio, 0.12) : s50, f100 = oscuro ? mezclar(tarjeta, medio, 0.18) : s100;
    const texto = legible(t700, [...superficies, f50, f100]), fuerte = legible(mezclar(oscuro ? texto : t900, tinta, oscuro ? 0.4 : 0), [...superficies, f50, f100]);
    Object.assign(v, {
      [`color-${nombre}-50`]: f50, [`color-${nombre}-100`]: f100, [`color-${nombre}-200`]: oscuro ? mezclar(tarjeta, medio, 0.4) : s200,
      [`color-${nombre}-700`]: texto, [`color-${nombre}-800`]: texto, [`color-${nombre}-900`]: fuerte, [`color-${nombre}-950`]: fuerte,
    });
  }
  return v;
}

// CSS listo para el <style id="tema-granja">. Sin apariencia guardada queda vacío: colores originales.
export function cssTema(apariencia: Apariencia | null) {
  if (!apariencia || !esColor(apariencia.fondo) || !esColor(apariencia.principal)) return "";
  const variables = Object.entries(variablesTema(apariencia)).map(([k, valor]) => `--${k}:${valor}`).join(";");
  return `html:root{color-scheme:${esOscuro(apariencia.fondo) ? "dark" : "light"};${variables}}`;
}
