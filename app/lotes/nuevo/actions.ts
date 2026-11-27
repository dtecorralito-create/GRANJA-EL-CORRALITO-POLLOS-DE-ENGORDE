"use server";

import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { edadLote, generarIdLote, validarNuevoLote } from "@/lib/lotes";
import { referencia } from "@/lib/operacion-diaria";
import { randomUUID } from "node:crypto";
import { calcularMuestraInicial } from "@/lib/peso-control";

export async function crearLote(formData: FormData) {
  const { perfil, supabase } = await exigirUsuario();
  const entrada = Object.fromEntries(formData);
  const muestra = Number(entrada.aves_muestra);
  const pesoIngresado = Number(entrada.peso_total);
  const unidad = entrada.unidad_peso === "g" ? "g" : "lb";
  const promedioLb = calcularMuestraInicial(pesoIngresado, muestra, unidad).promedioLb;
  const pesoInicial = Number.isFinite(promedioLb) && promedioLb > 0 ? Math.round(promedioLb * 100) / 100 : "";
  const validacion = validarNuevoLote({ ...entrada, peso_inicial: pesoInicial, unidad_peso: "lb" });
  if (!validacion.ok) redirect(`/lotes/nuevo?error=datos`);
  const { data: existentes } = await supabase.from("lotes").select("id_lote");
  const id_lote = generarIdLote(
    validacion.datos.fecha_ingreso,
    validacion.datos.genetica,
    (existentes ?? []).map((l) => l.id_lote),
  );
  if (!Number.isInteger(muestra) || muestra <= 0 || muestra > Number(validacion.datos.aves_iniciales) || !Number.isFinite(pesoIngresado) || pesoIngresado <= 0 || promedioLb >= 30) redirect("/lotes/nuevo?error=datos");
  const idOperacion = String(entrada.id_operacion ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(idOperacion)) redirect("/lotes/nuevo?error=datos");
  const [curvaRes, paramsRes] = await Promise.all([
    supabase.from("tabla_referencia").select("genetica,edad_dias,peso_lb,consumo_dia_lb,consumo_acum_lb").order("edad_dias"),
    supabase.from("parametros").select("nombre,valor").in("nombre", ["EDAD_INGRESO_DIAS"]),
  ]);
  const edadIngreso = Number(paramsRes.data?.find((x) => x.nombre === "EDAD_INGRESO_DIAS")?.valor ?? 1);
  const edad = edadLote(validacion.datos.fecha_ingreso, validacion.datos.fecha_ingreso, edadIngreso);
  const pesoRef = referencia(curvaRes.data ?? [], validacion.datos.genetica, edad) || null;
  const desviacion = pesoRef ? (promedioLb - pesoRef) / pesoRef * 100 : null;
  const { costo_pollito_total, ...resto } = validacion.datos;
  const { data, error } = await supabase.rpc("crear_lote", {
    p_id_lote: id_lote, p_fecha_ingreso: resto.fecha_ingreso, p_aves_iniciales: resto.aves_iniciales,
    p_genetica: resto.genetica, p_dias_objetivo: resto.dias_objetivo, p_galpon: resto.galpon || null,
    p_area_m2: resto.area_m2 || null, p_costo_pollito_total: perfil.rol === "admin" ? costo_pollito_total : 0,
    p_proveedor: resto.proveedor || null, p_peso_inicial_lb: promedioLb,
    p_aves_muestra: muestra, p_peso_total_lb: calcularMuestraInicial(pesoIngresado, muestra, unidad).totalLb,
    p_peso_prom_lb: promedioLb, p_peso_ref_lb: pesoRef, p_desviacion_pct: desviacion,
    p_obs: resto.obs || null, p_id_control: `C-${randomUUID()}`, p_id_operacion: idOperacion,
  });
  if (error?.code === "23505") redirect("/lotes/nuevo?error=colision");
  if (error) redirect("/lotes/nuevo?error=guardar");
  if (data?.repetido) redirect("/lotes/nuevo?error=repetido");
  redirect(`/lotes/${encodeURIComponent(id_lote)}`);
}
