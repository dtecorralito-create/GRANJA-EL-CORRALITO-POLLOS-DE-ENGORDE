import { describe, expect, it } from "vitest";
import { elegirDestinatarios, suscripcionVencida, validarAviso, type Suscripcion } from "@/lib/notificaciones";

const s = (id: number, usuario: string, rol: string, activo = true, eliminado = false): Suscripcion => ({ id, usuario, endpoint: `e${id}`, p256dh: "p", auth: "a", rol, activo, eliminado });
const subs = [s(1, "ana", "operario"), s(2, "ana", "operario"), s(3, "beto", "admin"), s(4, "carla", "operario", false), s(5, "dani", "operario", true, true)];

describe("avisos al celular", () => {
  it("todos: solo usuarios activos y no eliminados, todos sus teléfonos", () => {
    expect(elegirDestinatarios(subs, "todos").map((x) => x.id)).toEqual([1, 2, 3]);
  });
  it("por rol", () => {
    expect(elegirDestinatarios(subs, "operario").map((x) => x.id)).toEqual([1, 2]);
    expect(elegirDestinatarios(subs, "admin").map((x) => x.id)).toEqual([3]);
  });
  it("a una persona", () => {
    expect(elegirDestinatarios(subs, "beto").map((x) => x.id)).toEqual([3]);
    expect(elegirDestinatarios(subs, "carla")).toEqual([]);
  });
  it("valida título, mensaje y enlace interno", () => {
    expect(validarAviso({ titulo: "", mensaje: "x", enlace: "/" })).toEqual({ ok: false, error: "Escribe un título." });
    expect(validarAviso({ titulo: "Hola", mensaje: "", enlace: "/" })).toEqual({ ok: false, error: "Escribe el mensaje." });
    expect(validarAviso({ titulo: "Hola", mensaje: "x", enlace: "https://otro.com" }).ok).toBe(false);
    expect(validarAviso({ titulo: "Hola", mensaje: "x", enlace: "//otro.com" }).ok).toBe(false);
    expect(validarAviso({ titulo: " Vacuna ", mensaje: " Mañana 6 a. m. ", enlace: "/diario" })).toEqual({ ok: true, datos: { titulo: "Vacuna", mensaje: "Mañana 6 a. m.", enlace: "/diario" } });
  });
  it("teléfonos que ya no existen", () => {
    expect(suscripcionVencida(410)).toBe(true);
    expect(suscripcionVencida(404)).toBe(true);
    expect(suscripcionVencida(500)).toBe(false);
  });
});
