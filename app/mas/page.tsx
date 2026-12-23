import Link from "next/link";
import { salir } from "@/app/cuenta-inactiva/actions";
import { ActivarAvisos } from "@/components/avisos/ActivarAvisos";
import { exigirUsuario } from "@/lib/auth";
import { gruposMas } from "@/lib/nav-general";

export default async function Mas() {
  const { perfil } = await exigirUsuario();
  const grupos = gruposMas(perfil.rol === "admin", Boolean((perfil as { es_super?: boolean }).es_super));
  return <main className="panel space-y-6">
    <header><h1>Más</h1><p className="mb-0 text-gray-600">Registros, herramientas y configuración.</p></header>
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">{grupos.map((g) => <section key={g.titulo}>
      <h2 className="mb-2 font-semibold">{g.titulo}</h2>
      <ul className="m-0 list-none divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200 bg-card p-0">{g.items.map((i) => <li key={i.href}>
        <Link href={i.href} className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 no-underline hover:bg-gray-50"><span><strong className="block text-gray-900">{i.nombre}</strong><span className="block text-sm font-normal text-gray-600">{i.detalle}</span></span><span className="text-xl text-gray-500" aria-hidden="true">›</span></Link>
      </li>)}</ul>
    </section>)}</div>
    <ActivarAvisos />
    <form action={salir}><button className="boton boton-secundario">Cerrar sesión</button></form>
  </main>;
}
