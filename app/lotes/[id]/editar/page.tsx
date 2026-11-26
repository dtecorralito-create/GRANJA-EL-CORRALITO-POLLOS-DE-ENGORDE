import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { GENETICAS } from "@/lib/lotes";
import { actualizarLote } from "./actions";

export default async function EditarLote({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { supabase } = await exigirUsuario("admin");
  const { id } = await params;
  const { data: lote } = await supabase
    .from("v_lotes")
    .select("*")
    .eq("id_lote", decodeURIComponent(id))
    .maybeSingle();
  if (!lote) notFound();
  const error = (await searchParams).error;
  const action = actualizarLote.bind(null, lote.id_lote);
  return (
    <main className="panel">
      <h1>Editar lote</h1>
      {error && (
        <p role="alert">
          {error === "cerrado"
            ? "El lote está cerrado: no se puede editar"
            : "Revisa los datos e inténtalo de nuevo."}
        </p>
      )}
      <form action={action} className="tarjeta">
        <label>
          Fecha de ingreso
          <input
            name="fecha_ingreso"
            type="date"
            defaultValue={lote.fecha_ingreso}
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
            defaultValue={lote.aves_iniciales}
            required
          />
        </label>
        <fieldset>
          <legend>Genética</legend>
          {GENETICAS.map((g) => (
            <label key={g}>
              <input
                type="radio"
                name="genetica"
                value={g}
                defaultChecked={lote.genetica === g}
                required
              />{" "}
              {g}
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
            defaultValue={lote.dias_objetivo ?? 45}
            required
          />
        </label>
        <label>
          Galpón
          <input name="galpon" defaultValue={lote.galpon ?? ""} />
        </label>
        <label>
          Área (m²)
          <input
            name="area_m2"
            type="number"
            step="any"
            defaultValue={lote.area_m2 ?? ""}
          />
        </label>
        <label>
          Costo total de pollitos
          <input
            name="costo_pollito_total"
            type="number"
            min="0"
            step="0.01"
            defaultValue={lote.costo_pollito_total ?? 0}
          />
        </label>
        <label>
          Proveedor
          <input name="proveedor" defaultValue={lote.proveedor ?? ""} />
        </label>
        <label>
          Peso inicial (lb)
          <input
            name="peso_inicial"
            type="number"
            min="0"
            step="any"
            defaultValue={lote.peso_inicial_lb ?? ""}
          />
        </label>
        <input type="hidden" name="unidad_peso" value="lb" />
        <label>
          Observación
          <textarea name="obs" defaultValue={lote.obs ?? ""} />
        </label>
        <button>Guardar cambios</button>
      </form>
    </main>
  );
}
