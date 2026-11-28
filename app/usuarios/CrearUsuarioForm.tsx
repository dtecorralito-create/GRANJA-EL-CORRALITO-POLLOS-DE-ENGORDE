"use client";

import { useState } from "react";
import { Boton, Campo, Chips } from "@/components/ui";
import { validarClaveNueva } from "@/lib/permisos";
import { crearUsuario } from "./actions";

export function CrearUsuarioForm({ valores, errorCampo }: {
  valores: { nombre: string; correo: string; rol: string };
  errorCampo?: { campo: string; mensaje: string };
}) {
  const [clave, setClave] = useState("");
  const errorClave = clave ? validarClaveNueva(clave) : null;
  const mensaje = (campo: string) => errorCampo?.campo === campo ? errorCampo.mensaje : undefined;
  return <form action={crearUsuario}>
    <Campo etiqueta="Nombre" error={mensaje("nombre")}><input name="nombre" defaultValue={valores.nombre} required aria-invalid={Boolean(mensaje("nombre"))} /></Campo>
    <Campo etiqueta="Correo" error={mensaje("correo")}><input name="correo" type="email" defaultValue={valores.correo} required aria-invalid={Boolean(mensaje("correo"))} /></Campo>
    <Chips etiqueta="Rol" name="rol" opciones={["operario", "admin"]} valor={valores.rol || "operario"} />
    {mensaje("rol") && <p className="texto-error" role="alert">{mensaje("rol")}</p>}
    <Campo etiqueta="Contraseña temporal" ayuda="Mínimo 8 caracteres, con letras y números. La persona deberá cambiarla al entrar por primera vez." error={mensaje("clave")}>
      <input name="clave" type="text" autoComplete="off" spellCheck={false} data-lpignore="true" minLength={8} required value={clave} onChange={(e) => setClave(e.target.value)} aria-invalid={Boolean(errorClave || mensaje("clave"))} />
      {clave && <small className={errorClave ? "texto-error" : "texto-exito"} aria-live="polite">{errorClave ?? "Contraseña válida"}</small>}
    </Campo>
    <Boton type="submit">Crear usuario</Boton>
  </form>;
}
