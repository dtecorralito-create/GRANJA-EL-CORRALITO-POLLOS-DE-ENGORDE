import { exigirUsuario } from "@/lib/auth";
import Link from "next/link";
import { salir } from "@/app/cuenta-inactiva/actions";
export default async function Mas() {
 const { perfil } = await exigirUsuario();
 return <main className="panel"><h1>{"M\u00e1s"}</h1>{perfil.rol === "admin" && <section><h2>{"Administraci\u00f3n"}</h2><div className="rejilla-accesos"><Link className="acceso-grande" href="/usuarios"><strong>Usuarios</strong><span>Administrar accesos</span><span aria-hidden="true">{"\u203a"}</span></Link><div className="acceso-grande deshabilitado"><strong>{"Par\u00e1metros"}</strong><span>{"Pr\u00f3ximamente"}</span></div></div></section>}<form action={salir} className="salir-form"><button className="boton boton-secundario">{"Cerrar sesi\u00f3n"}</button></form></main>;
}
