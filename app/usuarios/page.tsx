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
  await exigirUsuario("admin");
  const supabase = await crearClienteServidor();
  const { data: perfiles } = await supabase.from("perfiles").select("id,nombre,correo,rol,activo").order("nombre");
  const q = await searchParams;

  return <main className="panel">
    <header className="encabezado-pagina"><div><span className="estado-etiqueta">Administración</span><h1>Usuarios</h1><p>Gestiona los accesos y permisos del equipo.</p></div></header>
    {q.error && q.error !== "campo" && <Aviso>{MENSAJES_ERROR[q.error] ?? "No se pudo completar la acción."}</Aviso>}
    {q.exito && <Aviso tipo="exito">Nombre y correo actualizados correctamente.</Aviso>}
    <div className="rejilla-tarjetas">
      <Tarjeta><h2>Agregar usuario</h2><CrearUsuarioForm valores={{ nombre: q.nombre ?? "", correo: q.correo ?? "", rol: q.rol ?? "operario" }} errorCampo={q.error === "campo" && q.campo && q.mensaje ? { campo: q.campo, mensaje: q.mensaje } : undefined} /></Tarjeta>
      {(perfiles ?? []).map((perfil) => <Tarjeta key={perfil.id}>
        <div className="encabezado-pagina"><div><h2>{perfil.nombre}</h2><p>{perfil.correo}</p></div><span className="estado-etiqueta">{perfil.activo ? "Activo" : "Inactivo"}</span></div>
        <p>Rol: {perfil.rol === "admin" ? "Administrador" : "Operario"}</p>
        <details><summary>Editar nombre</summary><form action={editarUsuario}>
          <input type="hidden" name="id" value={perfil.id} />
          <Campo etiqueta="Nombre"><input name="nombre" defaultValue={perfil.nombre} required /></Campo>
          <Campo etiqueta="Correo"><input name="correo" type="email" defaultValue={perfil.correo} required /></Campo>
          <Boton variante="secundario" type="submit">Guardar cambios</Boton>
        </form></details>
        <form action={actualizar}>
          <input type="hidden" name="id" value={perfil.id} />
          <Campo etiqueta="Acción"><select name="accion"><option value="rol">Cambiar rol</option><option value={perfil.activo ? "desactivar" : "activar"}>{perfil.activo ? "Desactivar" : "Reactivar"}</option><option value="clave">Restablecer clave</option></select></Campo>
          <Campo etiqueta="Rol nuevo"><select name="rol" defaultValue={perfil.rol}><option value="operario">Operario</option><option value="admin">Administrador</option></select></Campo>
          <Campo etiqueta="Nueva clave temporal"><input name="clave" type="text" autoComplete="off" spellCheck={false} data-lpignore="true" minLength={8} /></Campo>
          <Boton variante="secundario" type="submit">Aplicar cambios</Boton>
        </form>
      </Tarjeta>)}
    </div>
  </main>;
}
