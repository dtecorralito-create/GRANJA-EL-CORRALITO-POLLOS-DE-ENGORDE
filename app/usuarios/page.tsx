import { exigirUsuario } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { crearUsuario, actualizar } from "./actions";
import { Aviso, Boton, Campo, Chips, Navegacion, Tarjeta } from "@/components/ui";

const MENSAJES_ERROR: Record<string, string> = { existe: "Ese correo ya tiene una cuenta.", crear_auth: "No se pudo crear la cuenta. Revisa el correo y la contraseña.", crear_perfil: "Se creó la cuenta, pero no su perfil. Inténtalo de nuevo.", crear_revertir: "Falló la creación y no se pudo deshacer por completo. Revisa la lista de usuarios.", datos_invalidos: "Revisa los datos: nombre, correo válido y rol.", clave_invalida: "La contraseña temporal debe tener al menos 8 caracteres, con letras y números.", rol_invalido: "El rol debe ser administrador u operario.", propia: "No puedes quitarte el rol de administrador ni desactivar tu propia cuenta.", actualizar_perfil: "No se pudo guardar el cambio del usuario.", actualizar_auth: "No se pudo aplicar el cambio en la cuenta.", revertir_perfil: "Falló el cambio y no se pudo deshacer por completo.", leer_auth: "No se pudo leer la cuenta del usuario.", accion_invalida: "Acción no reconocida." };
export default async function Usuarios({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await exigirUsuario("admin");
  const s = await crearClienteServidor();
  const { data: perfiles } = await s.from("perfiles").select("id,nombre,correo,rol,activo").order("nombre");
  const q = await searchParams;
  return <><main className="panel"><header className="encabezado-pagina"><div><span className="estado-etiqueta">Administración</span><h1>Usuarios</h1><p>Gestiona los accesos y permisos del equipo.</p></div></header>
    {q.error && <Aviso>{MENSAJES_ERROR[q.error] ?? "No se pudo completar la acción."}</Aviso>}
    <div className="rejilla-tarjetas"><Tarjeta><h2>Agregar usuario</h2><form action={crearUsuario}><Campo etiqueta="Nombre"><input name="nombre" required /></Campo><Campo etiqueta="Correo"><input name="correo" type="email" required /></Campo><Chips etiqueta="Rol" name="rol" opciones={["operario", "admin"]} /><Campo etiqueta="Contraseña temporal"><input name="clave" type="password" minLength={8} required /></Campo><Boton type="submit">Crear usuario</Boton></form></Tarjeta>
    {(perfiles ?? []).map((p) => <Tarjeta key={p.id}><div className="encabezado-pagina"><div><h2>{p.nombre}</h2><p>{p.correo}</p></div><span className="estado-etiqueta">{p.activo ? "Activo" : "Inactivo"}</span></div><p>Rol: {p.rol === "admin" ? "Administrador" : "Operario"}</p><form action={actualizar}><input type="hidden" name="id" value={p.id} /><Campo etiqueta="Acción"><select name="accion"><option value="rol">Cambiar rol</option><option value={p.activo ? "desactivar" : "activar"}>{p.activo ? "Desactivar" : "Reactivar"}</option><option value="clave">Restablecer clave</option></select></Campo><Campo etiqueta="Rol nuevo"><select name="rol" defaultValue={p.rol}><option value="operario">Operario</option><option value="admin">Administrador</option></select></Campo><Campo etiqueta="Nueva clave temporal"><input name="clave" type="password" minLength={8} /></Campo><Boton variante="secundario" type="submit">Aplicar cambios</Boton></form></Tarjeta>)}</div>
  </main><Navegacion actual="Más" /></>;
}
