import { Acordeon } from "@/components/ui/Acordeon";
import { exigirUsuario } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { actualizar, editarUsuario } from "./actions";
import { CrearUsuarioForm } from "./CrearUsuarioForm";
import { Aviso, Boton, Campo, Tarjeta } from "@/components/ui";

const MENSAJES_ERROR: Record<string, string> = {
  crear_auth: "No se pudo crear la cuenta. Revisa el correo y la contraseña.",
  crear_perfil: "Se creó la cuenta, pero no su perfil. Inténtalo de nuevo.",
  crear_revertir: "Falló la creación y no se pudo deshacer por completo. Revisa la lista de usuarios.",
  propia: "No puedes quitarte el rol de administrador ni desactivar tu propia cuenta.",
  actualizar_perfil: "No se pudo guardar el cambio del usuario.",
  actualizar_auth: "No se pudo aplicar el cambio en la cuenta.",
  revertir_auth: "Falló el cambio y no se pudo restaurar el correo anterior.",
  revertir_perfil: "Falló el cambio y no se pudo deshacer por completo.",
  leer_auth: "No se pudo leer la cuenta del usuario.",
  accion_invalida: "Acción no reconocida.",
  edicion_invalida: "Revisa el nombre y el correo.",
  clave_invalida: "La clave temporal debe tener al menos 8 caracteres, con letras y números.",
  rol_invalido: "Selecciona un rol válido.",
  confirmar_eliminar: "Marca la casilla de confirmación para eliminar al usuario.",
  protegida: "La cuenta del superadministrador está protegida: solo ella misma puede cambiar sus datos.",
};

const MENSAJES_EXITO: Record<string, string> = {
  editado: "Nombre y correo actualizados correctamente.",
  rol: "Rol actualizado.",
  activado: "Usuario activado: ya puede entrar.",
  desactivado: "Usuario desactivado: ya no puede entrar.",
  clave: "Clave temporal asignada. Al entrar, la app le pedirá crear su contraseña.",
  eliminado: "Usuario eliminado. Sus registros se conservan.",
};

type ParametrosUsuarios = {
  error?: string;
  campo?: string;
  mensaje?: string;
  nombre?: string;
  correo?: string;
  rol?: string;
  exito?: string;
};

export default async function Usuarios({ searchParams }: { searchParams: Promise<ParametrosUsuarios> }) {
  const { user: usuarioActual } = await exigirUsuario("admin");
  const supabase = await crearClienteServidor();
  const { data: perfiles } = await supabase.from("perfiles").select("id,nombre,correo,rol,activo,es_super").eq("eliminado", false).order("nombre");
  const q = await searchParams;

  return <main className="panel">
    <header className="encabezado-pagina"><div><span className="estado-etiqueta">Administración</span><h1>Usuarios</h1><p>Gestiona los accesos y permisos del equipo.</p></div></header>
    {q.error && q.error !== "campo" && <Aviso>{MENSAJES_ERROR[q.error] ?? "No se pudo completar la acción."}</Aviso>}
    {q.exito && <Aviso tipo="exito">{MENSAJES_EXITO[q.exito] ?? "Cambios guardados."}</Aviso>}
    <div className="rejilla-tarjetas">
      <Acordeon titulo="Agregar usuario" detalle="Nombre, correo, rol y clave temporal" abierto={q.error === "campo"}><CrearUsuarioForm valores={{ nombre: q.nombre ?? "", correo: q.correo ?? "", rol: q.rol ?? "operario" }} errorCampo={q.error === "campo" && q.campo && q.mensaje ? { campo: q.campo, mensaje: q.mensaje } : undefined} /></Acordeon>
      {(perfiles ?? []).map((perfil) => <Tarjeta key={perfil.id}>
        <div className="encabezado-pagina"><div><h2>{perfil.nombre}</h2><p>{perfil.correo}</p></div><span className="estado-etiqueta">{perfil.activo ? "Activo" : "Inactivo"}</span></div>
        <p>Rol: {perfil.es_super ? "Superadministrador" : perfil.rol === "admin" ? "Administrador" : "Operario"}</p>
        {perfil.es_super && perfil.id !== usuarioActual.id && <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">Cuenta protegida: solo el superadministrador puede cambiar sus datos.</p>}
        {!(perfil.es_super && perfil.id !== usuarioActual.id) && <details><summary>Editar nombre</summary><form action={editarUsuario}>
          <input type="hidden" name="id" value={perfil.id} />
          <Campo etiqueta="Nombre"><input name="nombre" defaultValue={perfil.nombre} required /></Campo>
          <Campo etiqueta="Correo"><input name="correo" type="email" defaultValue={perfil.correo} required /></Campo>
          <Boton variante="secundario" type="submit">Guardar cambios</Boton>
        </form></details>}
        {/* Cada acción tiene su propio formulario y botón, para que no se mezclen. */}
        {perfil.id === usuarioActual.id && <p className="mt-3 border-t border-gray-200 pt-3 text-sm text-gray-700">Es tu cuenta: puedes editar tu nombre. <a href="/cambiar-clave" className="font-semibold">Cambiar mi contraseña</a></p>}
        {perfil.id !== usuarioActual.id && !perfil.es_super && <form action={actualizar} className="mt-3 space-y-2 border-t border-gray-200 pt-3">
          <input type="hidden" name="id" value={perfil.id} /><input type="hidden" name="accion" value="clave" />
          <Campo etiqueta="Asignar clave temporal" ayuda="Mínimo 8 caracteres, con letras y números. Se ve mientras la escribes."><input name="clave" type="text" autoComplete="off" spellCheck={false} data-lpignore="true" minLength={8} required /></Campo>
          <Boton variante="secundario" type="submit">Asignar clave temporal</Boton>
        </form>}
        {perfil.id !== usuarioActual.id && !perfil.es_super && <>
          <form action={actualizar} className="mt-3 space-y-2 border-t border-gray-200 pt-3">
            <input type="hidden" name="id" value={perfil.id} /><input type="hidden" name="accion" value="rol" />
            <Campo etiqueta="Rol"><select name="rol" defaultValue={perfil.rol}><option value="operario">Operario</option><option value="admin">Administrador</option></select></Campo>
            <Boton variante="secundario" type="submit">Guardar rol</Boton>
          </form>
          <form action={actualizar} className="mt-3 border-t border-gray-200 pt-3">
            <input type="hidden" name="id" value={perfil.id} /><input type="hidden" name="accion" value={perfil.activo ? "desactivar" : "activar"} />
            <Boton variante="secundario" type="submit">{perfil.activo ? "Desactivar usuario (no podrá entrar)" : "Activar usuario"}</Boton>
          </form>
          <details className="mt-3 border-t border-gray-200 pt-3"><summary className="cursor-pointer font-semibold text-red-700">Eliminar usuario</summary>
            <form action={actualizar} className="mt-2 space-y-2">
              <input type="hidden" name="id" value={perfil.id} /><input type="hidden" name="accion" value="eliminar" />
              <label className="flex items-start gap-2 text-sm text-gray-800"><input type="checkbox" name="confirmar" value="si" required className="mt-1" />Confirmo que quiero eliminar a {perfil.nombre}. No podrá volver a entrar; lo que registró se conserva.</label>
              <button type="submit" className="min-h-11 w-full rounded-full bg-red-600 px-4 font-semibold text-white">Eliminar definitivamente</button>
            </form>
          </details>
        </>}
      </Tarjeta>)}
    </div>
  </main>;
}
