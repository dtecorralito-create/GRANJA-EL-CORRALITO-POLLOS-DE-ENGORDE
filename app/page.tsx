import { exigirUsuario } from "@/lib/auth";
import { hoyGranja } from "@/lib/lotes";
import { TarjetaLote } from "@/components/TarjetaLote";
import { salir } from "./cuenta-inactiva/actions";
import Link from "next/link";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ ver?: string }>;
}) {
  const { perfil, supabase } = await exigirUsuario();
  const cerrado = (await searchParams).ver === "cerrados";
  const { data } = await supabase
    .from("v_lotes")
    .select("*")
    .eq("estado", cerrado ? "Cerrado" : "Activo")
    .order("fecha_ingreso", { ascending: false });
  return (
    <main className="panel">
      <h1>Granja El Corralito</h1>
      <p>
        Hola, {perfil.nombre}. Sesión: {perfil.rol}.
      </p>
      <section>
        <h2>Mis lotes</h2>
        <nav aria-label="Estado de lotes">
          <Link href="/">Activos</Link> ·{" "}
          <Link href="/?ver=cerrados">Cerrados</Link>
        </nav>
        <p>
          <Link className="boton" href="/lotes/nuevo">
            + Nuevo lote
          </Link>
        </p>
        {(data ?? []).length ? (
          data!.map((lote) => (
            <TarjetaLote key={lote.id_lote} lote={lote} hoy={hoyGranja()} />
          ))
        ) : (
          <p>No hay lotes {cerrado ? "cerrados" : "activos"} todavía.</p>
        )}
      </section>
      {perfil.rol === "admin" && (
        <p>
          <Link href="/usuarios">Usuarios</Link>
        </p>
      )}
      <form action={salir}>
        <button>Cerrar sesión</button>
      </form>
    </main>
  );
}
