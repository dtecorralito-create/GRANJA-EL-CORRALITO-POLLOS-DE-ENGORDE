import { salir } from "./actions";
export default function Page() {
  return (
    <main className="panel">
      <h1>Cuenta inactiva</h1>
      <p>Tu cuenta no está activa. Habla con el administrador.</p>
      <form action={salir}>
        <button>Salir</button>
      </form>
    </main>
  );
}
