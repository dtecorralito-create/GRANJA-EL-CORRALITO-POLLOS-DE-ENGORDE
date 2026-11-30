-- 0021 · Gasto compartido: cada fila por lote necesita su propio id_operacion (gastos_lote.id_operacion es único).
-- Antes todas usaban p_id_operacion y el segundo lote fallaba con "duplicate key ... gastos_lote_id_operacion_key".
-- Se deriva uno determinista por lote (md5 del id del gasto + lote): no se duplica al reintentar. Re-ejecutable.
do $$
declare
  d text;
  nuevo text;
begin
  d := pg_get_functiondef('public.registrar_gasto_compartido(date,text,text,numeric,text,numeric,numeric,text,text,text,text,text,text[],uuid)'::regprocedure);
  nuevo := replace(d,
    'v_parte,p_estado,p_id_operacion,auth.uid()',
    'v_parte,p_estado,md5(p_id_operacion::text||'':''||v_lote.id)::uuid,auth.uid()');
  if nuevo = d and position('md5(p_id_operacion::text' in d) = 0 then
    raise exception 'No se encontró el id_operacion por lote en registrar_gasto_compartido';
  end if;
  execute nuevo;
end $$;
