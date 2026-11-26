import { exigirUsuario } from "@/lib/auth";
import { GENETICAS, hoyGranja, PARAMETROS_ETAPA } from "@/lib/lotes";
import { crearLote } from "./actions";
import Link from "next/link";

export default async function NuevoLote({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { perfil } = await exigirUsuario();
  const error = (await searchParams).error;
  return (
    <main className="panel">
      <h1>Nuevo lote</h1>
      {error && (
        <p role="alert">
          {error === "colision"
            ? "Otro lote con la misma fecha y genética se creó al mismo tiempo; inténtalo de nuevo."
            : "Revisa los datos e inténtalo de nuevo."}
        </p>
      )}
      <form action={crearLote} className="tarjeta">
        <label>
          Fecha de ingreso
          <input
            name="fecha_ingreso"
            type="date"
            defaultValue={hoyGranja()}
            required
          />
        </label>
        <label>
          Aves iniciales
          <input
            name="aves_iniciales"
            type="number"
            min="1"
            max="1000000"
            required
          />
        </label>
        <fieldset>
          <legend>Genética</legend>
          {GENETICAS.map((g) => (
            <label key={g}>
              <input type="radio" name="genetica" value={g} required /> {g}
            </label>
          ))}
        </fieldset>
        <label>
          Días objetivo
          <input
            name="dias_objetivo"
            type="number"
            min="20"
            max="90"
            defaultValue={PARAMETROS_ETAPA.diasObjetivoDefault}
            required
          />
        </label>
        <label>
          Galpón
          <input name="galpon" />
        </label>
        <label>
          Área (m²)
          <input name="area_m2" type="number" step="any" />
        </label>
        {perfil.rol === "admin" && (
          <label>
            Costo total de pollitos
            <input
              name="costo_pollito_total"
              type="number"
              min="0"
              step="0.01"
              defaultValue="0"
            />
          </label>
        )}
        <label>
          Proveedor
          <input name="proveedor" />
        </label>
        <label>
          Peso inicial
          <input name="peso_inicial" type="number" min="0" step="any" />
        </label>
        <label>
          Unidad de peso
          <select name="unidad_peso">
            <option value="lb">Libras (lb)</option>
            <option value="g">Gramos (g)</option>
          </select>
        </label>
        <label>
          Observación
          <textarea name="obs" />
        </label>
        <button>Crear lote</button>
      </form>
      <p>
        <Link href="/">Volver</Link>
      </p>
    </main>
  );
}
