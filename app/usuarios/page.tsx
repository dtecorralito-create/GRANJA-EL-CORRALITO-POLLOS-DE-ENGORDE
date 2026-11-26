import { exigirUsuario } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { crearUsuario, actualizar } from "./actions";

// Mensajes claros para cada código de error que devuelven las acciones de usuarios.
const MENSAJES_ERROR: Record<string, string> = {
  existe: "Ese correo ya tiene una cuenta.",
  crear_auth:
    "No se pudo crear la cuenta. Revisa el correo (puede que ya exista) y la contraseña.",
  crear_perfil:
    "Se creó la cuenta, pero no su perfil. No se guardó nada; inténtalo de nuevo.",
  crear_revertir:
    "Falló la creación y no se pudo deshacer por completo. Revisa la lista de usuarios.",
  datos_invalidos: "Revisa los datos: nombre, correo válido y rol.",
  clave_invalida:
    "La contraseña temporal debe tener al menos 8 caracteres, con letras y números.",
  rol_invalido: "El rol debe ser administrador u operario.",
  propia:
    "No puedes quitarte el rol de administrador ni desactivar tu propia cuenta.",
  actualizar_perfil: "No se pudo guardar el cambio del usuario.",
  actualizar_auth:
    "No se pudo aplicar el cambio en la cuenta. No se guardó nada.",
  revertir_perfil:
    "Falló el cambio y no se pudo deshacer por completo. Revisa el estado del usuario.",
  leer_auth: "No se pudo leer la cuenta del usuario.",
  accion_invalida: "Acción no reconocida.",
};

export default async function Usuarios({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await exigirUsuario("admin");
  const s = await crearClienteServidor();
  const { data: perfiles } = await s
    .from("perfiles")
    .select("id,nombre,correo,rol,activo")
    .order("nombre");
  const q = await searchParams;
  return (
    <main className="panel">
      <h1>Usuarios</h1>
      {q.error && (
        <p role="alert">
          {MENSAJES_ERROR[q.error] ?? "No se pudo completar la acción."}
        </p>
      )}
      <section className="tarjeta">
        <h2>Nuevo usuario</h2>
        <form action={crearUsuario}>
          <label>
            Nombre
            <input name="nombre" required />
          </label>
          <label>
            Correo
            <input name="correo" type="email" required />
          </label>
          <label>
            Rol
            <select name="rol">
              <option value="operario">Operario</option>
              <option value="admin">Administrador</option>
            </select>
          </label>
          <label>
            Contraseña temporal
            <input name="clave" type="password" minLength={8} required />
          </label>
          <button>Crear usuario</button>
        </form>
      </section>
      {(perfiles ?? []).map((p) => (
        <section className="tarjeta" key={p.id}>
          <h2>{p.nombre}</h2>
          <p>
            {p.correo} · {p.rol} · {p.activo ? "Activo" : "Inactivo"}
          </p>
          <form action={actualizar}>
            <input type="hidden" name="id" value={p.id} />
            <label>
              Acción
              <select name="accion">
                <option value="rol">Cambiar rol</option>
                <option value={p.activo ? "desactivar" : "activar"}>
                  {p.activo ? "Desactivar" : "Reactivar"}
                </option>
                <option value="clave">Restablecer clave</option>
              </select>
            </label>
            <label>
              Rol nuevo
              <select name="rol">
                <option value="operario">Operario</option>
                <option value="admin">Administrador</option>
              </select>
            </label>
            <label>
              Nueva clave temporal
              <input name="clave" type="password" minLength={8} />
            </label>
            <button>Aplicar</button>
          </form>
        </section>
      ))}
    </main>
  );
}
