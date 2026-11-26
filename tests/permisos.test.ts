import { describe, it, expect } from "vitest";
import {
  puedeAcceder,
  sesionVencida,
  validarClaveNueva,
  SESION_MAX_MS,
  type Perfil,
} from "../lib/permisos";
const base: Perfil = {
  id: "1",
  nombre: "Ana",
  correo: "a@b.com",
  rol: "admin",
  activo: true,
};
describe("permisos y sesión", () => {
  it("valida perfiles", () => {
    expect(puedeAcceder(null)).toEqual({ ok: false, motivo: "sin_sesion" });
    expect(puedeAcceder({ ...base, activo: false })).toEqual({
      ok: false,
      motivo: "inactivo",
    });
    expect(puedeAcceder({ ...base, rol: "operario" }, "admin")).toEqual({
      ok: false,
      motivo: "sin_permiso",
    });
    expect(puedeAcceder(base)).toEqual({ ok: true });
    expect(puedeAcceder({ ...base, rol: "otro" as never })).toEqual({
      ok: false,
      motivo: "rol_invalido",
    });
  });
  it("vence a las ocho horas", () => {
    expect(sesionVencida(null, 0)).toBe(true);
    expect(sesionVencida(100, 100 + SESION_MAX_MS - 60000)).toBe(false);
    expect(sesionVencida(100, 100 + SESION_MAX_MS + 60000)).toBe(true);
  });
  it("valida contraseña", () => {
    expect(validarClaveNueva("abc")).toBeTruthy();
    expect(validarClaveNueva("abcdefgh")).toBeTruthy();
    expect(validarClaveNueva("abc12345")).toBeNull();
  });
});

import { decidirRedireccion } from "../lib/permisos";

describe("decidirRedireccion (middleware)", () => {
  const AHORA = 1_000_000_000_000;
  const base = {
    hayUsuario: true,
    debeCambiarClave: false,
    inicioMs: AHORA - 60_000,
    ahoraMs: AHORA,
    ruta: "/usuarios",
  };
  it("sin usuario en ruta protegida → /login", () => {
    expect(decidirRedireccion({ ...base, hayUsuario: false })).toBe("/login");
  });
  it("ruta pública sin usuario → sin redirección", () => {
    expect(
      decidirRedireccion({ ...base, hayUsuario: false, ruta: "/login" }),
    ).toBeNull();
  });
  it("sesión de 8 h y 1 min → cerrar por vencida", () => {
    expect(
      decidirRedireccion({ ...base, inicioMs: AHORA - SESION_MAX_MS - 60_000 }),
    ).toBe("/salir?motivo=vencida");
  });
  it("sesión de 7 h 59 min → sin redirección", () => {
    expect(
      decidirRedireccion({ ...base, inicioMs: AHORA - SESION_MAX_MS + 60_000 }),
    ).toBeNull();
  });
  it("sin cookie de inicio → se trata como vencida", () => {
    expect(decidirRedireccion({ ...base, inicioMs: null })).toBe(
      "/salir?motivo=vencida",
    );
  });
  it("contraseña temporal en otra ruta → /cambiar-clave", () => {
    expect(decidirRedireccion({ ...base, debeCambiarClave: true })).toBe(
      "/cambiar-clave",
    );
  });
  it("contraseña temporal en /cambiar-clave → sin redirección", () => {
    expect(
      decidirRedireccion({
        ...base,
        debeCambiarClave: true,
        ruta: "/cambiar-clave",
      }),
    ).toBeNull();
  });
});
