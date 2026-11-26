import { iniciarSesion } from "./actions";
import { Aviso, Boton, Campo, Tarjeta } from "@/components/ui";
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; vencida?: string }> }) {
  const q = await searchParams;
  return <main className="panel panel-formulario"><Tarjeta>
    <header className="marca-login"><span className="logo-marca" aria-hidden="true">🐓</span><h1>Granja El Corralito</h1><p>Pollos de engorde · Acceso al sistema</p></header>
    {q.error && <Aviso>Correo o contraseña incorrectos</Aviso>}{q.vencida && <Aviso tipo="exito">Tu sesión venció. Ingresa de nuevo.</Aviso>}
    <form action={iniciarSesion}><Campo etiqueta="Correo"><input name="correo" type="email" required autoComplete="username" /></Campo><Campo etiqueta="Contraseña"><input name="clave" type="password" required autoComplete="current-password" /></Campo><Boton type="submit">Ingresar</Boton></form>
  </Tarjeta></main>;
}
