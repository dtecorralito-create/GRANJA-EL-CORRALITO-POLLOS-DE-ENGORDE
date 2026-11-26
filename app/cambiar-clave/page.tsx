import { cambiarClave } from "./actions";
import { exigirUsuario } from "@/lib/auth";
import { Boton, Campo, CabeceraFormulario, Tarjeta } from "@/components/ui";
export default async function Page() {
  await exigirUsuario();
  return <main className="panel panel-formulario"><CabeceraFormulario titulo="Actualiza tu contraseña" detalle="Elige una clave segura de al menos 8 caracteres." /><Tarjeta><form action={cambiarClave}><Campo etiqueta="Nueva contraseña"><input name="clave" type="password" required minLength={8} autoComplete="new-password" /></Campo><Campo etiqueta="Repite la contraseña"><input name="repetir" type="password" required minLength={8} autoComplete="new-password" /></Campo><Boton type="submit">Guardar contraseña</Boton></form></Tarjeta></main>;
}
