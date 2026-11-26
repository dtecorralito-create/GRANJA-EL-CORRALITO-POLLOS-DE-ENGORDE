import { iniciarSesion } from "./actions";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; vencida?: string }>;
}) {
  const q = await searchParams;
  return (
    <main className="panel">
      <h1>Granja El Corralito</h1>
      <p>Pollos de engorde</p>
      {q.error && <p role="alert">Correo o contraseña incorrectos</p>}
      {q.vencida && <p>Tu sesión venció. Ingresa de nuevo.</p>}
      <form action={iniciarSesion}>
        <label>
          Correo
          <input name="correo" type="email" required autoComplete="username" />
        </label>
        <label>
          Contraseña
          <input
            name="clave"
            type="password"
            required
            autoComplete="current-password"
          />
        </label>
        <button>Ingresar</button>
      </form>
    </main>
  );
}
