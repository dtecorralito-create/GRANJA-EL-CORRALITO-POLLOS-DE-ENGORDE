import { cambiarClave } from "./actions";
import { exigirUsuario } from "@/lib/auth";
export default async function Page() {
  await exigirUsuario();
  return (
    <main className="panel">
      <h1>Cambiar contraseña</h1>
      <form action={cambiarClave}>
        <label>
          Nueva contraseña
          <input name="clave" type="password" required minLength={8} />
        </label>
        <label>
          Repite la contraseña
          <input name="repetir" type="password" required minLength={8} />
        </label>
        <button>Guardar contraseña</button>
      </form>
    </main>
  );
}
