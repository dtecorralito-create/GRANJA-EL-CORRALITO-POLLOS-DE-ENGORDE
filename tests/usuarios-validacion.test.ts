import { describe, expect, it } from "vitest";
import { validarDatosUsuario } from "../app/usuarios/validacion";

const datos = { nombre: "Ana", correo: "ana@granja.com", rol: "operario", clave: "granja123" };

describe("validación de creación de usuarios", () => {
  it("señala el nombre vacío", () => {
    expect(validarDatosUsuario({ ...datos, nombre: "  " })).toEqual({ campo: "nombre", mensaje: "Escribe el nombre del usuario." });
  });
  it("señala el correo inválido", () => {
    expect(validarDatosUsuario({ ...datos, correo: "correo-invalido" })).toEqual({ campo: "correo", mensaje: "Escribe un correo válido." });
  });
  it("señala el rol inválido", () => {
    expect(validarDatosUsuario({ ...datos, rol: "supervisor" })).toEqual({ campo: "rol", mensaje: "Selecciona un rol válido." });
  });
  it("explica la regla exacta de contraseña", () => {
    expect(validarDatosUsuario({ ...datos, clave: "solo letras" })).toEqual({ campo: "clave", mensaje: "La contraseña debe incluir letras y números." });
  });
  it("acepta los datos válidos", () => {
    expect(validarDatosUsuario(datos)).toBeNull();
  });
});
