"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
export async function salir() {
  const s = await crearClienteServidor();
  await s.auth.signOut();
  (await cookies()).delete("sesion_inicio");
  redirect("/login");
}
