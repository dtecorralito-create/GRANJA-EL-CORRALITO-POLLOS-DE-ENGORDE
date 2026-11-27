"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
export async function registrarGastoCompartido(form: FormData) {
 const {supabase}=await exigirUsuario("admin"); const idOperacion=String(form.get("id_operacion")??""); const ids=JSON.parse(String(form.get("ids_lote")??"[]")) as string[];
 const cantidad=Number(form.get("cantidad"))||null; const precio=Number(form.get("precio_unit"))||null; const directo=Number(form.get("monto"))||0; const monto=Math.round((directo>0?directo:(cantidad??0)*(precio??0))*100)/100;
 if(!idOperacion||!ids.length||monto<=0) redirect("/gastos?error=Completa+el+total+y+selecciona+lotes");
 const {data,error}=await supabase.rpc("registrar_gasto_compartido",{p_fecha:String(form.get("fecha")),p_categoria:String(form.get("categoria")),p_descripcion:String(form.get("descripcion")),p_cantidad:cantidad,p_unidad:null,p_precio_unit:precio,p_monto:monto,p_proveedor:String(form.get("proveedor")??"")||null,p_num_factura:String(form.get("num_factura")??"")||null,p_estado:String(form.get("estado")??"Pagado"),p_criterio:String(form.get("criterio")??"aves_vivas"),p_obs:String(form.get("obs")??"")||null,p_ids_lote:ids,p_id_operacion:idOperacion});
 if(error) redirect(`/gastos?error=${encodeURIComponent(error.message)}&id_operacion=${idOperacion}`); const resultado=data as {repetido?:boolean}; revalidatePath("/gastos"); ids.forEach((id)=>revalidatePath(`/lotes/${encodeURIComponent(id)}/gastos`)); redirect(`/gastos?mensaje=${encodeURIComponent(resultado.repetido?"Ya estaba registrado":"Compra compartida registrada")}`);
}
export async function borrarGastoCompartido(form: FormData) { const {supabase}=await exigirUsuario("admin"); const id=String(form.get("id_gasto_compartido")); const {error}=await supabase.rpc("borrar_gasto_compartido",{p_id_gasto_compartido:id}); if(error) throw new Error(`GRANJA: ${error.message}`); revalidatePath("/gastos"); redirect("/gastos?mensaje=Gasto+compartido+eliminado"); }

