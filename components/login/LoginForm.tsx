"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";

const CLAVE_CORREO = "granja-corralito-correo";

export default function LoginForm({ action }: { action: (formData: FormData) => void | Promise<void> }) {
  const [correo, setCorreo] = useState("");
  const [recordar, setRecordar] = useState(false);
  const [mostrarClave, setMostrarClave] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState(false);

  useEffect(() => {
    try {
      const guardado = window.localStorage.getItem(CLAVE_CORREO);
      if (guardado) {
        setCorreo(guardado);
        setRecordar(true);
      }
    } catch {
      // El almacenamiento puede estar deshabilitado por el navegador.
    }
  }, []);

  function recordarCorreo() {
    try {
      if (recordar && correo.trim()) window.localStorage.setItem(CLAVE_CORREO, correo.trim());
      else window.localStorage.removeItem(CLAVE_CORREO);
    } catch {
      // El inicio de sesión funciona aunque no se pueda guardar el correo.
    }
  }

  return (
    <form action={action} onSubmit={() => { recordarCorreo(); setEnviando(true); }} className="login-form">
      <label className="login-etiqueta" htmlFor="correo">Correo electrónico</label>
      <div className="login-campo"><Mail size={19} aria-hidden="true"/><input id="correo" name="correo" type="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={correo} onChange={(e) => setCorreo(e.target.value)} required autoComplete="username" placeholder="nombre@granja.com" /></div>
      <label className="login-etiqueta" htmlFor="clave">Contraseña</label>
      <div className="login-campo"><Lock size={19} aria-hidden="true"/><input id="clave" name="clave" type={mostrarClave ? "text" : "password"} required autoComplete="current-password" placeholder="Escribe tu contraseña"/><button className="login-ojo" type="button" onClick={() => setMostrarClave(!mostrarClave)} aria-label={mostrarClave ? "Ocultar contraseña" : "Mostrar contraseña"}>{mostrarClave ? <EyeOff size={19}/> : <Eye size={19}/>}</button></div>
      <div className="login-opciones"><label className="login-recordar"><input type="checkbox" checked={recordar} onChange={(e) => {setRecordar(e.target.checked); if (!e.target.checked) { try { window.localStorage.removeItem(CLAVE_CORREO); } catch { /* Almacenamiento opcional. */ } }} }/><span>Recordar mi correo</span></label><button type="button" className="login-enlace" onClick={() => setAviso(true)}>¿Olvidaste tu contraseña?</button></div>
      <button className="login-ingresar" type="submit" disabled={enviando}>{enviando ? "Ingresando…" : "Ingresar"}</button>
      {aviso && <div className="login-modal-fondo" role="presentation" onClick={() => setAviso(false)}><section className="login-modal" role="dialog" aria-modal="true" aria-labelledby="login-modal-titulo" onClick={(e) => e.stopPropagation()}><h3 id="login-modal-titulo">¿Necesitas una contraseña?</h3><p>Pide a tu administrador una contraseña temporal desde Más › Administración › Usuarios. Al entrar con ella, la app te pedirá crear una nueva.</p><button type="button" className="login-ingresar" onClick={() => setAviso(false)}>Entendido</button></section></div>}
      <style>{`
        .login-form{display:flex;flex-direction:column}.login-etiqueta{font-size:13px;font-weight:650;color:#29463a;margin:0 0 7px}.login-campo{height:50px;border:1px solid #b7d4c2;border-radius:999px;display:flex;align-items:center;gap:10px;padding:0 15px;margin-bottom:16px;color:#39745a;background:#f7fbf8;transition:border-color .15s,box-shadow .15s}.login-campo:focus-within{border-color:#31805b;box-shadow:0 0 0 3px #3a94601f}.login-campo input{min-width:0;flex:1;width:auto;min-height:0;padding:0;border:0!important;border-radius:0;background:transparent;color:#173c2f;font-size:16px;box-shadow:none!important}.login-campo input::placeholder{color:#82958a}.login-ojo{display:grid;place-items:center;width:36px;height:36px;border:0;border-radius:50%;color:#39745a;background:transparent;cursor:pointer}.login-opciones{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 19px;font-size:12px}.login-recordar{display:flex;align-items:center;gap:7px;color:#496456;white-space:nowrap}.login-recordar input{width:17px;height:17px;accent-color:#24744f}.login-enlace{border:0;padding:6px 0;background:transparent;color:#1c704b;font:inherit;font-weight:650;cursor:pointer;text-align:right}.login-ingresar{min-height:50px;width:100%;border:0;border-radius:999px;background:#059669;color:white;font-size:16px;font-weight:750;box-shadow:0 6px 15px #287a4b38;cursor:pointer;transition:filter .15s,transform .15s}.login-ingresar:hover{background:#047857}.login-ingresar:active{transform:scale(.99)}.login-ingresar:disabled{opacity:.7;cursor:wait}.login-modal-fondo{position:fixed;inset:0;z-index:50;display:grid;place-items:center;padding:18px;background:#092c25a6}.login-modal{width:min(100%,360px);border-radius:20px;padding:23px;background:white;box-shadow:0 24px 70px #06281f55}.login-modal h3{margin:0 0 10px;color:#173c2f;font-size:18px}.login-modal p{margin:0 0 20px;color:#435a4d;font-size:14px;line-height:1.55}
        @media(max-width:390px){.login-opciones{font-size:11px}}
      `}</style>
    </form>
  );
}

