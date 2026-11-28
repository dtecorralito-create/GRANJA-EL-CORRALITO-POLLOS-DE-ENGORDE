import Link from "next/link";
import { salir } from "@/app/cuenta-inactiva/actions";
import { iniciarSesion } from "./actions";
import LoginForm from "@/components/login/LoginForm";
import { obtenerPerfil } from "@/lib/auth";

function IlustracionGranja() {
  return (
    <svg className="login-ilustracion" viewBox="0 0 380 180" role="img" aria-label="Granja entre colinas verdes">
      <circle cx="344" cy="86" r="19" fill="#f6d98a" />
      <path d="M0 115 Q70 60 150 114 T310 103 T430 115 V190 H0Z" fill="#36795d" />
      <path d="M0 139 Q90 88 180 137 T360 128 T460 144 V190 H0Z" fill="#245f4d" />
      <g fill="#174b40">
        <path d="M41 123 54 88 67 123h-8l14 20H35l14-20z"/><path d="m77 133 11-30 11 30h-7l12 17H72l12-17z"/>
        <path d="m322 117 13-36 13 36h-8l14 21h-38l14-21z"/><path d="m352 132 10-28 10 28h-7l11 16h-28l11-16z"/>
      </g>
      <g transform="translate(140 82)">
        <path d="M0 30 50 0l50 30v53H0z" fill="#f3ead6"/><path d="M-7 31 50-5l57 36H93L50 5 7 31z" fill="#a85f42"/>
        <path d="M39 50h23v33H39z" fill="#668a69"/><path d="M12 42h18v16H12z" fill="#9dc7a8"/><path d="M70 42h18v16H70z" fill="#9dc7a8"/>
      </g>
      <g transform="translate(246 125)" fill="#fff3d0"><ellipse cx="0" cy="0" rx="11" ry="8"/><circle cx="8" cy="-7" r="5"/><path d="m13-7 7 3-7 3z" fill="#e59d4b"/><path d="m-3 7-2 6m9-6-1 6" stroke="#e59d4b" strokeWidth="2"/></g>
    </svg>
  );
}

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; vencida?: string }> }) {
  const q = await searchParams;
  // Si ya hay sesión abierta, se muestra con qué cuenta y se permite cerrarla para entrar con otra.
  const { perfil } = await obtenerPerfil();
  const sesionAbierta = perfil?.activo ? perfil : null;
  return (
    <main className="login-fondo">
      <div className="login-destellos" aria-hidden="true" />
      <section className="login-tarjeta">
        <header className="login-cabecera">
          <IlustracionGranja />
          <div className="login-marca"><h1>Granja El Corralito</h1><p>Pollos de engorde · Acceso al sistema</p></div>
        </header>
        <div className="login-cuerpo">
          <h2>INICIAR SESIÓN</h2>
          {q.error && <p className="login-error" role="alert">Correo o contraseña incorrectos. Revisa tus datos e inténtalo de nuevo.</p>}
          {q.vencida && <p className="login-exito" role="alert">Tu sesión venció. Ingresa de nuevo.</p>}
          {sesionAbierta ? (
            <div className="space-y-4 text-center">
              <p className="text-base text-gray-800">Ya tienes una sesión abierta como <strong>{sesionAbierta.nombre}</strong><br /><span className="text-sm text-gray-600">{sesionAbierta.correo}</span></p>
              <Link href="/" className="login-ingresar flex min-h-12 items-center justify-center rounded-full bg-emerald-600 font-semibold text-white no-underline">Continuar como {sesionAbierta.nombre}</Link>
              <form action={salir}>
                <button type="submit" className="min-h-12 w-full rounded-full border border-gray-300 bg-white font-semibold text-gray-900">Cerrar sesión y entrar con otra cuenta</button>
              </form>
            </div>
          ) : (
            <LoginForm action={iniciarSesion} />
          )}
        </div>
      </section>
      <style>{`
        .login-fondo{min-height:100svh;display:grid;place-items:center;padding:24px 16px;position:relative;overflow:hidden;background:linear-gradient(135deg,#0f4c45 0%,#2f8f6b 54%,#8fd3a8 100%)}
        .login-destellos{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 13% 22%,#ffffff30 0 2px,transparent 3px),radial-gradient(circle at 84% 19%,#ffffff38 0 2px,transparent 3px),radial-gradient(circle at 75% 79%,#d5ffe633 0 3px,transparent 4px),radial-gradient(circle at 22% 76%,#ffffff26 0 2px,transparent 3px)}
        .login-tarjeta{position:relative;width:min(100%,380px);overflow:hidden;border-radius:24px;background:white;box-shadow:0 28px 70px #063e354d;border:1px solid #ffffff70}
        .login-cabecera{height:214px;position:relative;display:flex;align-items:flex-start;justify-content:center;text-align:center;color:#fff;background:linear-gradient(155deg,#14594e,#28785c);overflow:hidden}
        .login-ilustracion{position:absolute;bottom:0;left:0;width:100%;height:145px;z-index:0}
        .login-marca{position:relative;z-index:1;padding:20px 12px 0;text-shadow:0 1px 8px #124b3c66}.login-marca h1{font-size:23px;line-height:1.2;font-weight:750;letter-spacing:-.03em;margin:0;color:#fff}.login-marca p{margin:7px 0 0;font-size:13px;color:#fff}
        .login-cuerpo{padding:25px 24px 27px}.login-cuerpo h2{margin:0 0 19px;color:#183d32;font-size:16px;font-weight:800;letter-spacing:.12em;text-align:center}
        .login-error,.login-exito{padding:11px 13px;border-radius:12px;font-size:14px;margin:0 0 14px}.login-error{background:#fff0ed;color:#9c3024;border:1px solid #f4c6be}.login-exito{background:#edf8f0;color:#205c38;border:1px solid #c6e7ce}
        @media(max-width:390px){.login-fondo{padding:16px 12px}.login-cabecera{height:205px}.login-cuerpo{padding:23px 20px 24px}}
      `}</style>
    </main>
  );
}

