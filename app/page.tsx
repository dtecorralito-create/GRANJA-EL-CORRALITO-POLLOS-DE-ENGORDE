import { exigirUsuario } from "@/lib/auth";
import { salir } from "./cuenta-inactiva/actions";
export default async function Home() {
  const { perfil } = await exigirUsuario();
  return (
    <main className="panel">
      <h1>Granja El Corralito</h1>
      <p>
        Hola, {perfil.nombre}. Sesión: {perfil.rol}.
      </p>
      <section className="tarjeta">
        <h2>Próximamente: Lotes</h2>
        <p>Muy pronto podrás gestionar los lotes de engorde.</p>
      </section>
      {perfil.rol === "admin" && (
        <p>
          <a href="/usuarios">Usuarios</a>
        </p>
      )}
      <form action={salir}>
        <button>Cerrar sesión</button>
      </form>
    </main>
  );
}
