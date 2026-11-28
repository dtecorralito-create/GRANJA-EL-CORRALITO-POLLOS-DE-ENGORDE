"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { puedeAcceder } from "@/lib/permisos";
export async function iniciarSesion(form: FormData) {
  const s = await crearClienteServidor();
  const { data, error } = await s.auth.signInWithPassword({
    email: String(form.get("correo") ?? "").trim().toLowerCase(),
    password: String(form.get("clave")),
  });
  if (error || !data.user) redirect("/login?error=1");
  const { data: p } = await s
    .from("perfiles")
    .select("id,nombre,correo,rol,activo")
    .eq("id", data.user.id)
    .maybeSingle();
  const ok = puedeAcceder(p as never);
  if (!ok.ok) {
    await s.auth.signOut();
    redirect("/cuenta-inactiva");
  }
  const c = await cookies();
  c.set("sesion_inicio", String(Date.now()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 28800,
    path: "/",
  });
  if (data.user.app_metadata?.debe_cambiar_clave === true)
    redirect("/cambiar-clave");
  redirect("/");
}
