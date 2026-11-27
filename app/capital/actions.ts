"use server";

import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";

const tipos = ["Aporte de capital", "Retiro Dueño", "Devolución Dueño", "Préstamo recibido", "Pago de préstamo", "Ingreso extra"];

export async function guardarCapital(formulario: FormData) {
  const { user, supabase } = await exigirUsuario("admin");
  const tipo = String(formulario.get("tipo") ?? "");
  const monto = Number(formulario.get("monto"));
  const concepto = String(formulario.get("concepto") ?? "").trim();
  const fecha = String(formulario.get("fecha") ?? "");
  const idOperacion = String(formulario.get("id_operacion") ?? "");
  if (!tipos.includes(tipo) || !Number.isFinite(monto) || monto <= 0 || !concepto || !fecha || !idOperacion) redirect("/capital?error=datos");
  const { error } = await supabase.from("capital_movimientos").insert({
    fecha, tipo, monto: Math.round(monto * 100) / 100, concepto,
    obs: String(formulario.get("obs") ?? "").trim() || null,
    id_operacion: idOperacion, created_by: user.id,
  });
  if (error) redirect(error.code === "23505" ? "/capital?repetido=1" : "/capital?error=guardar");
  redirect("/capital?guardado=1");
}
