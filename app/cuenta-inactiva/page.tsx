import { salir } from "./actions";
import { Boton, Tarjeta } from "@/components/ui";
export default function Page() {
  return <main className="panel panel-formulario"><Tarjeta><header className="marca-login"><span className="logo-marca" aria-hidden="true">!</span><h1>Cuenta inactiva</h1></header><p>Tu cuenta no está activa. Habla con el administrador para recuperar el acceso.</p><form action={salir}><Boton type="submit">Salir</Boton></form></Tarjeta></main>;
}
